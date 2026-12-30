import * as NodeFSP from 'node:fs/promises'
import * as NodeHttp from 'node:http'
import type * as NodeNet from 'node:net'
import * as NodeOS from 'node:os'
import * as NodePath from 'node:path'

import { WebSocketServer, type WebSocket } from 'ws'
import { afterEach, expect, test } from 'vite-plus/test'

import { save } from '../src/files.ts'
import { Transport } from '../src/index.ts'
import { LocalFiles } from '../src/local-files.ts'

const cleanups: Array<() => Promise<void> | void> = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup()
})

type Told = { readonly method?: string; readonly params?: { readonly state?: string } }

/** The other end of a connection, the files it has, and what is told to a library that uses the connection. */
async function connected({ files = {} as Record<string, string>, refuses = false }) {
  const server = NodeHttp.createServer(({ url }, response) => {
    const file = files[url!.slice(1)]
    response.writeHead(file === undefined ? 404 : 200).end(file)
  })
  const sockets = new WebSocketServer({ noServer: true })
  const relay = Promise.withResolvers<WebSocket>()
  server.on('upgrade', (request, socket, head) => {
    if (refuses) socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n')
    else sockets.handleUpgrade(request, socket, head, relay.resolve)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const folder = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), 'bromate-sdk-'))
  cleanups.push(async () => {
    server.closeAllConnections()
    server.close()
    await NodeFSP.rm(folder, { recursive: true })
  })

  const host = `127.0.0.1:${(server.address() as NodeNet.AddressInfo).port}`
  const transport = new Transport(`ws://${host}/`, async (id) => ({
    url: id in files ? `http://${host}/${id}` : null,
    filename: '../../december.pdf',
  }))
  const closed = new Promise<string | undefined>((resolve) => (transport.onclose = resolve))
  const told: Array<Told | string> = []
  const waiting: Array<() => void> = []
  transport.onmessage = (message) => {
    told.push(message)
    waiting.shift()?.()
  }
  return {
    transport,
    folder,
    closed,
    relay: relay.promise,
    /** What a library is told next. */
    async next() {
      if (told.length === 0) await new Promise<void>((resolve) => waiting.push(resolve))
      return told.shift()!
    },
  }
}

const over = (guid: string, more: object = {}) =>
  JSON.stringify({ method: 'Browser.downloadProgress', params: { guid, state: 'completed', ...more } })

test('a download is on the disk before the library hears that it is over', async () => {
  const { transport, relay, folder, next } = await connected({ files: { one: 'the invoice' } })
  transport.send({
    id: 1,
    method: 'Browser.setDownloadBehavior',
    params: { behavior: 'allowAndName', downloadPath: folder, eventsEnabled: true },
  })
  // Where the browser has it says nothing on this computer.
  ;(await relay).send(over('one', { filePath: '/Users/ada/Downloads/december.pdf' }))
  expect(await next()).toEqual(JSON.parse(over('one')))
  expect(await NodeFSP.readFile(NodePath.join(folder, 'one'), 'utf8')).toBe('the invoice')

  // Playwright would give an empty file for one that it takes to be complete.
  ;(await relay).send(over('nowhere'))
  expect(await next()).toMatchObject({ params: { guid: 'nowhere', state: 'canceled' } })
  expect(await NodeFSP.readdir(folder)).toEqual(['one'])
})

test('a program without a folder has the browser read what it downloaded, and nothing else', async () => {
  const { transport, relay, next } = await connected({})
  const socket = await relay
  const asked: Array<object> = []
  socket.on('message', (data) => asked.push(JSON.parse(String(data))))
  const params = { behavior: 'default', eventsEnabled: true }
  transport.send({ id: 1, method: 'Browser.setDownloadBehavior', params })
  const filePath = '/Users/ada/Downloads/december.pdf'
  socket.send(over('one', { filePath }))
  expect(await next()).toEqual(JSON.parse(over('one', { filePath })))

  const choose = (id: number, ...files: ReadonlyArray<string>) => ({
    id,
    method: 'DOM.setFileInputFiles',
    params: { objectId: '1', files },
  })
  transport.send(choose(2, filePath))
  await expect.poll(() => asked).toContainEqual(choose(2, filePath))
  transport.send(choose(3, filePath, '/Users/ada/notes.txt'))
  await expect.poll(() => asked).toHaveLength(3)
  // It begins to put together those of this computer.
  expect(asked[2]).toMatchObject({ method: 'Runtime.callFunctionOn' })
})

test('a file that is saved by its name stays in the folder, and next to one that has the name', async () => {
  const { transport, relay, folder, next } = await connected({ files: { one: 'first', two: 'second' } })
  const params = { behavior: 'allow', downloadPath: NodePath.join(folder, 'new') }
  transport.send(JSON.stringify({ id: 1, method: 'Browser.setDownloadBehavior', params }))
  const socket = await relay
  // Puppeteer doesn't ask for the events, and speaks in text.
  const asked = await new Promise((resolve) => socket.once('message', (data) => resolve(String(data))))
  expect(JSON.parse(asked as string)).toMatchObject({ id: 1, params: { eventsEnabled: true } })
  for (const id of ['one', 'two']) {
    socket.send(over(id))
    expect(await next()).toBe(over(id))
  }
  expect(await NodeFSP.readdir(folder)).toEqual(['new'])
  const saved = await NodeFSP.readdir(params.downloadPath)
  const read = (name: string) => NodeFSP.readFile(NodePath.join(params.downloadPath, name), 'utf8')
  expect(await Promise.all(saved.map(read))).toEqual(expect.arrayContaining(['first', 'second']))
  expect(saved).toHaveLength(2)
})

test('a file is never one of the names that Windows has for devices', async () => {
  const path = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), 'bromate-sdk-'))
  cleanups.push(() => NodeFSP.rm(path, { recursive: true }))
  for (const filename of ['con', 'Aux.tar.gz', 'com1 .txt', 'console.txt'])
    await save({ path, byId: false }, { id: 'one', filename }, (async function* () {})())
  expect((await NodeFSP.readdir(path)).sort()).toEqual(['_Aux.tar.gz', '_com1 .txt', '_con', 'console.txt'])
})

test('what is still asked for when the connection closes ends with it', async () => {
  const told = Promise.withResolvers<object>()
  const files: LocalFiles = new LocalFiles({
    send: () => {},
    tell: told.resolve,
    save: () => Promise.resolve(),
    choose: async (ask) => {
      files.close()
      await ask('Target.getTargetInfo', {})
    },
  })
  files.send({ id: 1, method: 'DOM.setFileInputFiles', params: { objectId: '1', files: ['/plan.pdf'] } })
  expect(await told.promise).toMatchObject({ id: 1, error: { message: 'The connection closed.' } })
})

test('a download that has a path for its id is saved nowhere', async () => {
  const { transport, relay, folder, next } = await connected({ files: { '../evil': 'evil' } })
  const params = { behavior: 'allowAndName', downloadPath: NodePath.join(folder, 'new'), eventsEnabled: true }
  transport.send({ id: 1, method: 'Browser.setDownloadBehavior', params })
  ;(await relay).send(over('../evil'))
  expect(await next()).toMatchObject({ params: { guid: '../evil', state: 'canceled' } })
  expect(await NodeFSP.readdir(folder)).toEqual([])
})

test('a program is told why there is no connection, and why it closed', async () => {
  const refused = await connected({ refuses: true })
  refused.transport.send({ id: 1, method: 'Browser.getVersion' })
  const why = 'Unexpected server response: 502'
  // Puppeteer shows the error of its first command, and nothing of why a connection closed.
  expect(await Promise.race([refused.next(), refused.closed])).toMatchObject({
    id: 1,
    error: { message: why },
  })
  expect(await refused.closed).toBe(why)

  const { closed, relay } = await connected({})
  ;(await relay).close(4002, 'A person took over.')
  expect(await closed).toBe('A person took over. (4002)')
})

test('a message can be as large as a picture of a long page', async () => {
  const { relay, next } = await connected({})
  const data = 'x'.repeat(20_000_000)
  ;(await relay).send(JSON.stringify({ id: 1, result: { data } }))
  expect(await next()).toEqual({ id: 1, result: { data } })
})
