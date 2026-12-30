import * as NodeUtil from 'node:util'

import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test'

import {
  ConnectionError,
  FileNotFoundError,
  FileRefusedError,
  Handoff,
  PageNotReadError,
  Session,
} from '../src/index.ts'
import { answering, browser, ODD_PATH, PNG, session, sessionNotFound } from './server.ts'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const nothing = () => new Response(null, { status: 204 })
const handoff = (status: string, reason: string | null = null) => ({
  json: { id: 'handoff-1', status, reason },
})

test('what the API answers with does what can be done with it', async () => {
  const { bromate, requests } = answering([
    { json: { data: [browser] } },
    { json: { ...browser, name: 'Laptop' } },
    nothing(),
  ])
  const { data } = await bromate.browsers.list()
  const renamed = await data[0]!.update({ name: 'Laptop' })
  expect(renamed.name).toBe('Laptop')
  await renamed.remove()
  expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
    'GET https://api.test/v1/browsers',
    'PATCH https://api.test/v1/browsers/browser-1',
    'DELETE https://api.test/v1/browsers/browser-1',
  ])
})

test('it is only what the API said when it is written down', async () => {
  const { bromate } = answering([{ json: { ...session, later: 'A field of the future' } }])
  const got = await bromate.sessions.get('session-1')
  expect(got).toBeInstanceOf(Session)
  expect(JSON.parse(JSON.stringify(got))).toEqual(session)
  // Its token would be in every log.
  expect(NodeUtil.inspect(got)).toContain("cdpUrl: '...'")
})

test('the address of a downloaded file is not in logs', async () => {
  const file = {
    id: 'download-1',
    filename: 'invoice.pdf',
    size: 3,
    url: 'https://api.test/files/1?signature=secret',
    problem: null,
    createdAt: '2026-12-24T09:00:00.000Z',
  }
  const { bromate, requests } = answering([{ json: session }, { json: { data: [file] } }])
  const { data } = await (await bromate.sessions.get('session-1')).downloads.list()
  expect(requests.at(-1)!.url).toBe('https://api.test/v1/sessions/session-1/downloads')
  expect(data[0]!.url).toBe(file.url)
  expect(NodeUtil.inspect(data)).not.toContain('secret')
})

test('a session ends with the block it is used in, however that is left', async () => {
  const { bromate, requests } = answering([{ json: session }, nothing(), { json: session }, sessionNotFound])
  const work = async (fails: boolean) => {
    await using mine = await bromate.sessions.create({ browserId: 'browser-1', title: 'Checking prices' })
    if (fails) throw new Error('The shop is closed')
    return mine.id
  }
  expect(await work(false)).toBe('session-1')
  // It was over already, which hides nothing.
  await expect(work(true)).rejects.toThrow('The shop is closed')
  expect(requests.map(({ method }) => method)).toEqual(['POST', 'DELETE', 'POST', 'DELETE'])
  expect(requests[0]!.body).toEqual({ browserId: 'browser-1', title: 'Checking prices' })
})

test('a handoff is waited for until someone answers it', async () => {
  const { bromate, requests } = answering([
    { json: session },
    handoff('waiting'),
    handoff('waiting'),
    handoff('done', 'Signed in'),
  ])
  const mine = await bromate.sessions.get('session-1')
  const asked = await mine.handoffs.create({ message: 'Sign in' })
  const answer = asked.wait()
  await vi.advanceTimersByTimeAsync(3_000)
  expect(await answer).toMatchObject({ status: 'done', reason: 'Signed in' })
  expect(requests.at(-1)!.url).toBe('https://api.test/v1/sessions/session-1/handoffs/handoff-1')
  // It has nothing left to wait for.
  expect(await (await answer).wait()).toBeInstanceOf(Handoff)
  expect(requests).toHaveLength(4)
})

test('a page is read by the client itself', async () => {
  const page = {
    browserId: browser.id,
    url: 'https://example.com/',
    statusCode: 404,
    title: 'Not here',
    description: null,
    language: 'en',
    links: [{ url: 'https://example.com/home', text: 'Home' }],
  }
  const notRead = { _tag: 'PageNotRead', reason: 'not_a_page', message: 'It is a file.' }
  const { bromate, requests } = answering([{ json: page }, { status: 422, json: notRead }])
  const asked = { url: 'https://example.com', formats: ['links'], onlyMainContent: false } as const
  expect(await bromate.scrape(asked)).toEqual(page)
  expect(requests).toMatchObject([{ method: 'POST', url: 'https://api.test/v1/scrape', body: asked }])
  const error = await bromate.scrape({ url: 'https://example.com/a.pdf' }).catch((thrown: unknown) => thrown)
  expect(error).toBeInstanceOf(PageNotReadError)
  expect(error).toMatchObject({ status: 422, message: 'It is a file.', body: { reason: 'not_a_page' } })
})

test('files go to a session and come back as they are', async () => {
  const listed = { path: ODD_PATH, size: 8, changedAt: '2026-12-24T09:00:00.000Z' }
  const busy = { status: 503, json: {}, headers: { 'retry-after': '0' } }
  const { bromate, requests } = answering([
    { json: session },
    busy,
    nothing(),
    nothing(),
    nothing(),
    new Response(PNG),
    new Response(new Uint8Array()),
    { json: { data: [listed] } },
    nothing(),
  ])
  const { files } = await bromate.sessions.get('session-1')
  const written = files.write(ODD_PATH, PNG)
  await vi.runAllTimersAsync()
  await written
  await files.write('/größe.txt', 'größe')
  await files.write('.', '')
  expect(await files.read(ODD_PATH)).toEqual(PNG)
  expect(await files.read('/empty')).toEqual(new Uint8Array())
  expect(await files.list()).toEqual({ data: [listed] })
  await files.remove(ODD_PATH)

  const asked = requests.slice(1).map(({ method, url }) => {
    const { pathname, searchParams } = new URL(url)
    return [method, pathname, searchParams.get('path')]
  })
  const content = '/v1/sessions/session-1/files/content'
  expect(asked).toEqual([
    ['PUT', content, ODD_PATH],
    ['PUT', content, ODD_PATH],
    ['PUT', content, '/größe.txt'],
    ['PUT', content, '.'],
    ['GET', content, ODD_PATH],
    ['GET', content, '/empty'],
    ['GET', '/v1/sessions/session-1/files', null],
    ['DELETE', content, ODD_PATH],
  ])
  const sent = requests.slice(1, 5)
  expect(sent.map(({ body }) => Buffer.from(body as Uint8Array).toString('latin1'))).toEqual(
    [PNG, PNG, 'größe', ''].map((data) => Buffer.from(data as string).toString('latin1')),
  )
  for (const { headers } of sent) expect(headers.get('content-type')).toBe('application/octet-stream')
})

test('a file that can’t be read or written is an error of its own', async () => {
  const notFound = { _tag: 'FileNotFound', path: '/no.csv', message: 'There is no /no.csv.' }
  const refused = { _tag: 'FileRefused', path: '/downloads/a', reason: 'read_only', message: 'It stays.' }
  const { bromate } = answering([
    { status: 404, json: notFound },
    { status: 422, json: refused },
  ])
  const { files } = bromate.sessions
  const missing = await files.read('session-1', '/no.csv').catch((error: unknown) => error)
  expect(missing).toBeInstanceOf(FileNotFoundError)
  expect(missing).toMatchObject({ status: 404, message: 'There is no /no.csv.', body: notFound })
  const failed = await files.write('session-1', '/downloads/a', PNG).catch((error: unknown) => error)
  expect(failed).toBeInstanceOf(FileRefusedError)
  expect(failed).toMatchObject({ status: 422, body: { reason: 'read_only' } })
})

test('rows go to a table, and asking for them is tried again', async () => {
  const found = { rows: [{ shop: 'Clogs', price: '12' }], more: false }
  const { bromate, requests } = answering([
    { json: session },
    { json: { added: 1, updated: 0 } },
    { json: { added: 0, updated: 1 } },
    new Error('lost'),
    { json: found },
    new Error('lost'),
  ])
  const { tables } = await bromate.sessions.get('session-1')
  const path = '/workspace/prices.csv'
  const rows = [{ shop: 'Clogs', price: 15, open: true, note: null }]
  expect(await tables.append({ path, rows })).toEqual({ added: 1, updated: 0 })
  expect(await tables.upsert({ path, key: ['shop'], rows })).toEqual({ added: 0, updated: 1 })
  const asked = tables.rows({ path, where: { price: 12 }, limit: 5 })
  await vi.runAllTimersAsync()
  expect(await asked).toEqual(found)
  // It may be there twice then.
  await expect(tables.append({ path, rows })).rejects.toThrow(ConnectionError)
  const url = 'https://api.test/v1/sessions/session-1/tables'
  const query = { method: 'POST', url: `${url}/query`, body: { path, where: { price: 12 }, limit: 5 } }
  const append = { method: 'POST', url: `${url}/rows`, body: { path, rows } }
  expect(requests.slice(1)).toMatchObject([
    append,
    { method: 'PUT', url: `${url}/rows`, body: { path, key: ['shop'], rows } },
    query,
    query,
    append,
  ])
})

test('waiting for a handoff can be given up', async () => {
  const { bromate } = answering([handoff('waiting'), handoff('waiting')])
  const asked = await bromate.sessions.handoffs.get('session-1', 'handoff-1')
  const controller = new AbortController()
  const answer = asked.wait({ signal: controller.signal }).catch((error: unknown) => error)
  await vi.advanceTimersByTimeAsync(100)
  controller.abort('Never mind')
  expect(await answer).toBe('Never mind')
})
