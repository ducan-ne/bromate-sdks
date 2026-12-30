import { Bromate, type ClientOptions } from '../src/index.ts'

type Request = {
  readonly method: string
  readonly url: string
  readonly headers: Headers
  readonly body: unknown
}

/** What a request is answered with: JSON, a whole answer, or an error that keeps it from arriving. */
type Reply =
  | Response
  | Error
  | { readonly json: unknown; readonly status?: number; readonly headers?: Record<string, string> }

const KEY = 'bromate_test'

/** A client, and Bromate as it answers: with each reply in turn. It is an error to ask for more. */
export function answering(replies: ReadonlyArray<Reply>, options: ClientOptions = {}) {
  const left = [...replies]
  const requests: Array<Request> = []
  const bromate = new Bromate({
    apiKey: KEY,
    baseUrl: 'https://api.test',
    fetch: async (url, init) => {
      init.signal?.throwIfAborted()
      const { method = 'GET', body } = init
      const headers = new Headers(init.headers)
      const isJson = headers.get('content-type') === 'application/json'
      requests.push({ method, url, headers, body: isJson ? JSON.parse(String(body)) : body })
      const reply = left.shift()
      if (reply === undefined) throw new Error(`Nobody expected ${method} ${url}`)
      if (reply instanceof Error) throw reply
      if (reply instanceof Response) return reply
      return Response.json(reply.json, { status: reply.status ?? 200, headers: reply.headers ?? {} })
    },
    ...options,
  })
  return { bromate, requests, left }
}

export const browser = {
  id: 'browser-1',
  ownerId: 'user-1',
  name: 'Work laptop',
  shared: null,
  online: true,
  private: false,
  createdAt: '2026-12-24T09:00:00.000Z',
  updatedAt: '2026-12-24T09:00:00.000Z',
  access: 'manage',
}

export const session = {
  id: 'session-1',
  browserId: browser.id,
  title: 'Checking prices',
  connected: false,
  createdAt: '2026-12-24T09:00:00.000Z',
  cdpUrl: 'wss://api.test/v1/sessions/session-1/cdp?token=1',
  viewerUrl: 'https://test/browsers/browser-1',
}

/** One that nobody would name so, with all that means something in an address. */
export const ODD_PATH = '/Preise & Größe #1?/50%+ 名.csv'
/** Isn't UTF-8. */
export const PNG = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x00, 0xff)

export const sessionNotFound = {
  status: 404,
  json: { _tag: 'SessionNotFound', id: session.id, message: 'There is no such session.' },
}
