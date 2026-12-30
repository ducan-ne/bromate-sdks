import { afterEach, beforeEach, expect, expectTypeOf, test, vi } from 'vite-plus/test'

import { MaybeSentError, NeedsConfirmationError, type SiteTypes, WrongArgumentsError } from '../src/index.ts'
import { answering } from './server.ts'

const answered = (result: unknown) => ({ json: { browserId: 'browser-1', sessionId: 'session-1', result } })
const thread = { threadId: '18c2f0', subject: 'Lunch', messages: [] }

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** What a call comes to, however long it might wait to try again. */
async function outcome(call: Promise<unknown>): Promise<unknown> {
  const settled = call.catch((error: unknown) => error)
  await vi.runAllTimersAsync()
  return settled
}

test('a function of a site is a method with its types, and answers with its result', async () => {
  const { bromate, requests } = answering([answered(thread), answered({ url: 'https://mail.google.com/' })])
  const read = await bromate.sites.gmail.read('18c2f0', { html: true })
  expectTypeOf(read).toEqualTypeOf<SiteTypes.gmail.Thread>()
  expect(read).toEqual(thread)
  const page = await bromate.sites.gmail.open('18c2f0')
  expect(page.url).toBe('https://mail.google.com/')
  expect(requests).toMatchObject([
    {
      method: 'POST',
      url: 'https://api.test/v1/sites/gmail/read',
      body: { args: ['18c2f0', { html: true }] },
    },
    { url: 'https://api.test/v1/sites/gmail/open' },
  ])
  expect(requests[0]!.body).toEqual({ args: ['18c2f0', { html: true }] })
})

test('it is called where one says, which holds for nothing else', async () => {
  const { bromate, requests } = answering([answered({}), answered([]), answered([])])
  const where = { browserId: 'browser-1', sessionId: 'session-1' }
  const mail = { to: 'ada@example.com', text: 'Hi' }
  const headers = { 'x-program': 'lunch' }
  await bromate.sites.with({ ...where, confirmed: true, headers }).gmail.send(mail)
  await bromate.sites.gmail.accounts()
  // The same by name, with where it was done.
  const { sessionId } = await bromate.sites.call('gmail', 'accounts', where)
  expect(sessionId).toBe('session-1')
  expect(requests.map(({ body }) => body)).toEqual([
    { args: [mail], ...where, confirmed: true },
    { args: [] },
    where,
  ])
  expect(requests.map((request) => request.headers.get('x-program'))).toEqual(['lunch', null, null])
  expect(requests[1]!.url).toBe(requests[2]!.url)
})

test('nothing is sent twice, however a call fails', async () => {
  const mail = { to: 'ada@example.com', text: 'Hi' }
  const maybeSent = { _tag: 'MaybeSent', message: 'Nobody knows whether it was sent.' }
  const lost = new TypeError('fetch failed')
  const failures = [
    { reply: { status: 422, json: maybeSent }, name: 'MaybeSentError' },
    { reply: { status: 502, json: { _tag: 'SiteFailed', message: 'It broke.' } }, name: 'SiteFailedError' },
    { reply: { status: 503, json: {} }, name: 'ApiError' },
    { reply: lost, name: 'ConnectionError' },
  ]
  for (const { reply, name } of failures) {
    const { bromate, requests } = answering([reply], { maxRetries: 5 })
    expect(await outcome(bromate.sites.gmail.send(mail))).toMatchObject({ name })
    expect(requests).toHaveLength(1)
  }

  // It never answers.
  const fetch = vi.fn(
    (_: string, { signal }: RequestInit) =>
      new Promise<Response>((_resolve, reject) =>
        signal!.addEventListener('abort', () => reject(signal!.reason as Error)),
      ),
  )
  vi.useRealTimers()
  const { bromate } = answering([], { fetch, timeout: 5 })
  await expect(bromate.sites.gmail.send(mail)).rejects.toMatchObject({ name: 'TimeoutError' })
  expect(fetch).toHaveBeenCalledOnce()
})

test('a call that Bromate had no room for is sent again, as nothing was begun', async () => {
  const busy = { status: 429, json: {}, headers: { 'retry-after': '3' } }
  const { bromate, requests } = answering([busy, answered([])])
  expect(await outcome(bromate.sites.gmail.accounts())).toEqual([])
  expect(requests).toHaveLength(2)
})

test('what it can’t do is an error of its own', async () => {
  const { bromate } = answering([
    { status: 428, json: { _tag: 'NeedsConfirmation', message: 'Ask a person.' } },
    { status: 400, json: { _tag: 'WrongArguments', message: 'gmail.send: `to` is missing.' } },
    { status: 422, json: { _tag: 'MaybeSent', message: 'Look first.' } },
  ])
  const send = () => bromate.sites.gmail.send({ to: '', text: 'Hi' }).catch((error: unknown) => error)
  expect(await send()).toBeInstanceOf(NeedsConfirmationError)
  expect(await send()).toBeInstanceOf(WrongArgumentsError)
  expect(await send()).toBeInstanceOf(MaybeSentError)
})
