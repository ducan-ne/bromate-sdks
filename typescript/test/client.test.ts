import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test'

import {
  ApiError,
  Bromate,
  BromateError,
  BrowserNotFoundError,
  ConnectionError,
  TimeoutError,
  UnauthorizedError,
} from '../src/index.ts'
import { answering, browser, session, sessionNotFound } from './server.ts'

const down = { status: 503, json: { message: 'Try later' } }
const lost = new TypeError('fetch failed')

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

/** What a call comes to, however long it waits before it tries again. */
async function outcome<Value>(call: Promise<Value>): Promise<Value | unknown> {
  const settled = call.catch((error: unknown) => error)
  await vi.runAllTimersAsync()
  return settled
}

describe('a client', () => {
  test('takes its key and address from the environment, or from its options', async () => {
    vi.stubEnv('BROMATE_API_KEY', '')
    expect(() => new Bromate()).toThrow('Make one under “Who has access”')
    vi.stubEnv('BROMATE_API_KEY', 'from-environment')
    vi.stubEnv('BROMATE_BASE_URL', 'https://environment.test/')
    const { bromate, requests } = answering([{ json: { data: [] } }, { json: { data: [] } }], {
      apiKey: undefined,
      baseUrl: undefined,
    })
    await bromate.browsers.list()
    expect(requests[0]).toMatchObject({ method: 'GET', url: 'https://environment.test/v1/browsers' })
    expect(requests[0]!.headers.get('authorization')).toBe('Bearer from-environment')

    const given = answering([{ json: { data: [] } }], { baseUrl: 'https://given.test//' })
    await given.bromate.browsers.list()
    expect(given.requests[0]!.url).toBe('https://given.test/v1/browsers')
    expect(given.requests[0]!.headers.get('authorization')).toBe('Bearer bromate_test')
  })

  test('sends a body as JSON, and the headers of a call over its own', async () => {
    const { bromate, requests } = answering([{ json: browser }, { json: browser }], {
      headers: { 'x-client': 'yes', 'x-both': 'client' },
    })
    await bromate.browsers.get('browser-1')
    expect(requests[0]!.headers.has('content-type')).toBe(false)
    await bromate.browsers.update('browser-1', { name: 'Laptop' }, { headers: { 'x-both': 'call' } })
    expect(requests[1]).toMatchObject({ method: 'PATCH', body: { name: 'Laptop' } })
    expect(Object.fromEntries(requests[1]!.headers)).toMatchObject({
      'content-type': 'application/json',
      'x-client': 'yes',
      'x-both': 'call',
    })
  })

  test('keeps an id from leading somewhere else', async () => {
    const { bromate, requests } = answering([{ json: browser }])
    await bromate.browsers.get('a/b?c')
    expect(requests[0]!.url).toBe('https://api.test/v1/browsers/a%2Fb%3Fc')
    for (const id of ['', '.', '..', undefined as unknown as string]) {
      await expect(bromate.sessions.end(id)).rejects.toThrow('is no id')
    }
    expect(requests).toHaveLength(1)
  })
})

describe('an error', () => {
  test('is of the class the API has for it', async () => {
    const body = { _tag: 'BrowserNotFound', id: 'browser-1', message: 'There is no such browser.' }
    const { bromate } = answering([{ status: 404, json: body }])
    const error = await outcome(bromate.browsers.get('browser-1'))
    expect(error).toBeInstanceOf(BrowserNotFoundError)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toBeInstanceOf(BromateError)
    expect(error).toMatchObject({
      name: 'BrowserNotFoundError',
      message: 'There is no such browser.',
      status: 404,
      body,
    })
  })

  test('that this version doesn’t know is still one of the API', async () => {
    const replies = [
      { status: 418, json: { _tag: 'constructor', message: 'New' } },
      new Response('<h1>Not here</h1>', { status: 404, headers: { 'content-type': 'text/html' } }),
      new Response(null, { status: 400 }),
    ]
    const { bromate } = answering(replies)
    const errors = []
    for (const _ of replies) errors.push(await outcome(bromate.browsers.list()))
    expect(errors).toMatchObject([
      { name: 'ApiError', status: 418, message: 'New' },
      {
        name: 'ApiError',
        status: 404,
        body: '<h1>Not here</h1>',
        message: 'Bromate answered with status 404.',
      },
      { name: 'ApiError', status: 400, body: undefined, message: 'Bromate answered with status 400.' },
    ])
  })

  test('is thrown when something else than the API answers', async () => {
    const { bromate, requests } = answering([new Response('<h1>Welcome</h1>')])
    expect(await outcome(bromate.browsers.list())).toMatchObject({
      name: 'BromateError',
      message: expect.stringContaining("Is it Bromate's API?"),
    })
    expect(requests).toHaveLength(1)
  })
})

describe('a request that fails', () => {
  test('is sent again while that may help', async () => {
    const { bromate, requests } = answering([down, lost, { json: { data: [browser] } }])
    expect(await outcome(bromate.browsers.list())).toMatchObject({ data: [{ name: 'Work laptop' }] })
    expect(requests).toHaveLength(3)
  })

  test('is given up after a while, or at once', async () => {
    const often = answering([lost, lost, lost])
    expect(await outcome(often.bromate.browsers.list())).toMatchObject({
      name: 'ConnectionError',
      message: "Bromate can't be reached at https://api.test.",
      cause: lost,
    })
    expect(often.left).toEqual([])
    const once = answering([down], { maxRetries: 3 })
    expect(await outcome(once.bromate.browsers.list({ maxRetries: 0 }))).toMatchObject({ status: 503 })
    const wrong = answering([{ status: 401, json: { _tag: 'Unauthorized', message: 'No' } }])
    expect(await outcome(wrong.bromate.browsers.list())).toBeInstanceOf(UnauthorizedError)
  })

  test('makes nothing twice', async () => {
    for (const failure of [down, lost]) {
      const { bromate, requests } = answering([failure])
      expect(await outcome(bromate.sessions.create({ browserId: 'browser-1' }))).toBeInstanceOf(BromateError)
      expect(requests).toHaveLength(1)
    }
    // It wasn't looked at.
    const busy = { status: 429, json: {}, headers: { 'retry-after': '3' } }
    const { bromate, requests } = answering([busy, { json: session }])
    const created = bromate.sessions.create({ browserId: 'browser-1' })
    await vi.advanceTimersByTimeAsync(2_900)
    expect(requests).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(200)
    expect(await created).toMatchObject({ id: 'session-1' })
  })

  test('is not waited for when Bromate asks for too long', async () => {
    const { bromate } = answering([{ status: 429, json: {}, headers: { 'retry-after': '3600' } }])
    await expect(bromate.browsers.list()).rejects.toMatchObject({ status: 429 })
  })

  test('has ended what is gone the next time', async () => {
    const { bromate } = answering([lost, sessionNotFound, sessionNotFound])
    expect(await outcome(bromate.sessions.end('session-1'))).toBeUndefined()
    expect(await outcome(bromate.sessions.end('session-1'))).toMatchObject({ name: 'SessionNotFoundError' })
  })
})

describe('a call', () => {
  /** Never answers by itself. */
  const silent = (_url: string, { signal }: RequestInit) =>
    new Promise<Response>((_, reject) => {
      signal!.addEventListener('abort', () => reject(signal!.reason))
    })

  test('ends when it takes too long', async () => {
    vi.useRealTimers()
    const { bromate } = answering([], { fetch: silent, maxRetries: 0, timeout: 60_000 })
    const error = await bromate.browsers.list({ timeout: 5 }).catch((reason: unknown) => reason)
    expect(error).toBeInstanceOf(TimeoutError)
    expect(error).toBeInstanceOf(ConnectionError)
    expect(error).toMatchObject({ message: "Bromate didn't answer within 5 ms." })
  })

  test('takes too long for the `fetch` that sends it, which was reached', async () => {
    const node = new TypeError('fetch failed', {
      cause: Object.assign(new Error('Headers Timeout Error'), { name: 'HeadersTimeoutError' }),
    })
    const bun = new DOMException('The operation timed out.', 'TimeoutError')
    for (const cause of [node, bun]) {
      const { bromate, requests } = answering([cause])
      const error = await bromate.sites.call('tiktok', 'post', {}).catch((reason: unknown) => reason)
      expect(error).toBeInstanceOf(TimeoutError)
      expect(error).toMatchObject({ message: "Bromate didn't answer in time.", cause })
      expect(requests).toHaveLength(1)
    }
  })

  test('ends when it is told to, also while it waits to try again', async () => {
    const reason = new Error('Enough')
    const controller = new AbortController()
    const asking = answering([], { fetch: silent }).bromate.browsers.list({ signal: controller.signal })
    controller.abort(reason)
    await expect(asking).rejects.toBe(reason)

    const later = new AbortController()
    const { bromate, requests } = answering([down])
    const waiting = bromate.browsers.list({ signal: later.signal }).catch((error: unknown) => error)
    await vi.advanceTimersByTimeAsync(10)
    later.abort(reason)
    expect(await waiting).toBe(reason)
    expect(requests).toHaveLength(1)
  })
})
