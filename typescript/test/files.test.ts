import * as NodeFS from 'node:fs'
import * as NodeOS from 'node:os'
import * as NodePath from 'node:path'
import * as NodeUtil from 'node:util'

import { expect, onTestFinished, test, vi } from 'vite-plus/test'

import { LARGEST_REQUEST } from '../src/generated/constants.ts'
import { ApiError, type ClientOptions, FileRefusedError } from '../src/index.ts'
import { answering } from './server.ts'

const nothing = () => new Response(null, { status: 204 })
const busy = { status: 503, json: {}, headers: { 'retry-after': '0' } }
const urlOf = (part: number) => `https://files.test/film/${part}?token=signed`
const uploadIn = (parts: number, partSize: number) => ({
  json: { partSize, urls: Array.from({ length: parts }, (_, index) => urlOf(index + 1)) },
})

/** One byte more than a request takes. No two parts of it are the same. */
const large = () => new Uint8Array(LARGEST_REQUEST + 1).map((_, index) => index % 251)

const bytesIn = async (body: unknown) => Buffer.from(await new Response(body as Blob).arrayBuffer())

test('a file that is too large for a request goes in parts, which need no key', async () => {
  const { bromate, requests } = answering(
    [busy, uploadIn(3, 10_000_000), nothing(), busy, nothing(), nothing()],
    { headers: { 'x-program': 'films' } },
  )
  const film = large()
  await bromate.sessions.files.write('session-1', '/film.mp4', film)
  expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
    'POST https://api.test/v1/sessions/session-1/files/uploads',
    // Making it twice does no harm.
    'POST https://api.test/v1/sessions/session-1/files/uploads',
    `PUT ${urlOf(1)}`,
    `PUT ${urlOf(2)}`,
    `PUT ${urlOf(2)}`,
    `PUT ${urlOf(3)}`,
  ])
  const [, upload, first, failed, second, third] = requests
  expect(upload!.body).toEqual({ path: '/film.mp4', size: LARGEST_REQUEST + 1 })
  for (const { headers } of [first!, failed!, second!, third!]) {
    expect(headers.has('authorization')).toBe(false)
    expect(headers.get('x-program')).toBe('films')
  }
  expect(Buffer.compare(await bytesIn(failed!.body), await bytesIn(second!.body))).toBe(0)
  const sent = await Promise.all([first!, second!, third!].map(({ body }) => bytesIn(body)))
  expect(sent.map(({ length }) => length)).toEqual([10_000_000, 10_000_000, 5_000_001])
  expect(Buffer.compare(Buffer.concat(sent), film)).toBe(0)
})

test('a file from the disk isn’t read before it is sent', async () => {
  const folder = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), 'bromate-sdk-'))
  onTestFinished(() => NodeFS.rmSync(folder, { recursive: true }))
  const path = NodePath.join(folder, 'film.mp4')
  const film = large()
  NodeFS.writeFileSync(path, film)
  const { bromate, requests } = answering([uploadIn(2, 20_000_000), nothing(), nothing()])
  await bromate.sessions.files.write('session-1', '/film.mp4', await NodeFS.openAsBlob(path))
  const parts = requests.slice(1).map(({ body }) => body)
  for (const part of parts) expect(part).toBeInstanceOf(Blob)
  expect(Buffer.compare(Buffer.concat(await Promise.all(parts.map(bytesIn))), film)).toBe(0)
})

test('what one request takes goes in one', async () => {
  const { bromate, requests } = answering([nothing(), nothing()])
  const most = new Uint8Array(LARGEST_REQUEST)
  await bromate.sessions.files.write('session-1', '/film.mp4', most)
  await bromate.sessions.files.write('session-1', '/film.mp4', new Blob([most]))
  expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual(
    Array(2).fill('PUT https://api.test/v1/sessions/session-1/files/content?path=%2Ffilm.mp4'),
  )
  expect(requests[0]!.headers.get('authorization')).toBe('Bearer bromate_test')
})

test('a part or an upload that is refused says why', async () => {
  const film = large()
  const gone = new Response('This link is not valid any more.', { status: 403 })
  const late = answering([uploadIn(3, 10_000_000), nothing(), gone])
  const failed = await late.bromate.sessions.files
    .write('session-1', '/film.mp4', film)
    .catch((error: unknown) => error)
  expect(failed).toBeInstanceOf(ApiError)
  expect(failed).toMatchObject({ status: 403, message: 'This link is not valid any more.' })

  const refused = { _tag: 'FileRefused', path: '/film.mp4', reason: 'no_room', message: 'It is full.' }
  const full = answering([{ status: 422, json: refused }])
  await expect(full.bromate.sessions.files.write('session-1', '/film.mp4', film)).rejects.toBeInstanceOf(
    FileRefusedError,
  )
  expect(full.requests).toHaveLength(1)
})

test('an upload can be given to somebody else, and isn’t in logs', async () => {
  const { bromate } = answering([uploadIn(1, 100_000_000)])
  const upload = await bromate.sessions.files.createUpload('session-1', { path: '/film.mp4', size: 3 })
  expect(JSON.parse(JSON.stringify(upload))).toEqual({ partSize: 100_000_000, urls: [urlOf(1)] })
  expect(NodeUtil.inspect(upload)).toContain("urls: '...'")
})

test('files and functions of sites have ten minutes, unless one says another time', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout')
  onTestFinished(() => timeout.mockRestore())
  const answered = { json: { browserId: 'browser-1', sessionId: 'session-1', result: [] } }
  const calls = async (options?: ClientOptions) => {
    const replies = [{ json: { data: [] } }, new Response('a'), nothing(), answered, answered]
    const { sessions, sites } = answering(replies, options).bromate
    await sessions.files.list('session-1')
    await sessions.files.read('session-1', '/a')
    await sessions.files.write('session-1', '/a', 'a')
    await sites.call('gmail', 'accounts', {})
    await sites.gmail.accounts()
  }
  await calls()
  await calls({ timeout: 5_000 })
  expect(timeout.mock.calls.flat()).toEqual([60_000, ...Array(4).fill(600_000), ...Array(5).fill(5_000)])
  await answering([new Response('a')]).bromate.sessions.files.read('session-1', '/a', { timeout: 7_000 })
  expect(timeout).toHaveBeenLastCalledWith(7_000)
})
