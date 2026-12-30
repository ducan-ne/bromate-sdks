import { ApiError, BromateError, ConnectionError, TimeoutError } from './errors.ts'
import { BASE_URL, LARGEST_REQUEST } from './generated/constants.ts'
import { errorClasses } from './generated/errors.ts'
import type { Upload } from './generated/types.ts'

export interface ClientOptions {
  /** A key from “Who has access” in Bromate. `BROMATE_API_KEY` in the environment by default. */
  readonly apiKey?: string | undefined
  /** Where the API is. `BROMATE_BASE_URL` in the environment by default, and else https://api.bromate.co. */
  readonly baseUrl?: string | undefined
  /**
   * How many milliseconds one try of a request may take. A minute by default, and ten for one with a file in it or a function of a site.
   */
  readonly timeout?: number | undefined
  /** How often a request that failed is sent again when that may help. Twice by default. */
  readonly maxRetries?: number | undefined
  /** Sent with every request. */
  readonly headers?: Readonly<Record<string, string>> | undefined
  /** What sends the requests. The global `fetch` by default. */
  readonly fetch?: ((url: string, init: RequestInit) => Promise<Response>) | undefined
}

/** What one call does differently. */
export interface RequestOptions extends Pick<ClientOptions, 'headers' | 'maxRetries' | 'timeout'> {
  /** Ends the call, which then throws the signal's reason. */
  readonly signal?: AbortSignal | undefined
}

/** What a file is to have in it. A text is sent as UTF-8, and a `Blob` of a file on the disk is read while it is sent. */
export type FileContent = string | ArrayBuffer | Blob | Uint8Array

/** What the operation asks for, besides what one call does differently. */
interface Request extends RequestOptions {
  /** Sent as JSON. */
  readonly body?: unknown
  /** Sent as it is. */
  readonly data?: FileContent
  /** Whether what comes back is no JSON, unless it is an error. */
  readonly answersWithBytes?: boolean
  /** Whether minutes may go by before there is an answer. With a file it is so anyway. */
  readonly takesMinutes?: boolean
  /** Whether it does no harm to send it twice, although it is a POST. */
  readonly canRepeat?: boolean
  /** Whether the path is a whole address, which needs no key as it is signed. */
  readonly isSigned?: boolean
}

type Method = 'DELETE' | 'GET' | 'PATCH' | 'POST' | 'PUT'

const ACCEPTED = 'application/json, application/octet-stream'
const MINUTE = 60_000
const LONGEST_DELAY = 8_000
/** A server that asks for more than this gets its error thrown instead. */
const LONGEST_WAIT = MINUTE

const environment = (name: string): string | undefined => {
  const value = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[
    name
  ]
  return value === '' ? undefined : value
}

/** Sends requests, and sends them again. */
export class Client {
  readonly #options: ClientOptions
  readonly #apiKey: string
  readonly #baseUrl: string

  constructor(options: ClientOptions = {}) {
    const apiKey = options.apiKey ?? environment('BROMATE_API_KEY')
    if (!apiKey) {
      throw new BromateError(
        'There is no API key. Make one under “Who has access” in Bromate, and give it as `apiKey` or in BROMATE_API_KEY.',
      )
    }
    this.#options = options
    this.#apiKey = apiKey
    this.#baseUrl = (options.baseUrl ?? environment('BROMATE_BASE_URL') ?? BASE_URL).replace(/\/+$/, '')
  }

  async request<Answer>(method: Method, path: string, options: Request = {}): Promise<Answer> {
    const maxRetries = options.maxRetries ?? this.#options.maxRetries ?? 2
    for (let retries = 0; ; retries++) {
      try {
        return (await this.#send(method, path, options)) as Answer
      } catch (error) {
        // The try before did it, and its answer was lost.
        if (retries > 0 && method === 'DELETE' && error instanceof ApiError && error.status === 404) {
          return undefined as Answer
        }
        const canRepeat = options.canRepeat ?? method !== 'POST'
        const delay =
          retries < maxRetries && mayHelp(canRepeat, error) ? delayAfter(error, retries) : undefined
        if (delay === undefined || delay > LONGEST_WAIT) throw error
        await sleep(delay, options.signal)
      }
    }
  }

  /** Sends a file in one request, or in parts to where `createUpload` says when it is too large for that. */
  async write(
    path: string,
    data: FileContent,
    createUpload: (size: number) => Promise<Upload>,
    options?: RequestOptions,
  ): Promise<void> {
    const file = typeof data === 'string' || data instanceof ArrayBuffer ? bytesOf(data) : data
    const size = file instanceof Blob ? file.size : file.byteLength
    if (size <= LARGEST_REQUEST) return this.request('PUT', path, { ...options, data: file })
    const { partSize, urls } = await createUpload(size)
    for (const [index, url] of urls.entries()) {
      const bounds = [index * partSize, (index + 1) * partSize] as const
      // Neither copies anything.
      const part = file instanceof Blob ? file.slice(...bounds) : file.subarray(...bounds)
      await this.request<void>('PUT', url, { ...options, data: part, isSigned: true })
    }
  }

  async #send(
    method: Method,
    path: string,
    {
      answersWithBytes = false,
      body,
      data,
      headers,
      isSigned = false,
      signal,
      takesMinutes = data !== undefined || answersWithBytes,
      timeout = this.#options.timeout ?? (takesMinutes ? 10 * MINUTE : MINUTE),
    }: Request,
  ): Promise<unknown> {
    const sent = new Headers({ accept: ACCEPTED, authorization: `Bearer ${this.#apiKey}` })
    if (body !== undefined) sent.set('content-type', 'application/json')
    if (data !== undefined) sent.set('content-type', 'application/octet-stream')
    for (const [name, value] of Object.entries({ ...this.#options.headers, ...headers }))
      sent.set(name, value)
    if (isSigned) sent.delete('authorization')
    const late = AbortSignal.timeout(timeout)
    const send = this.#options.fetch ?? fetch
    let response: Response
    let bytes: Uint8Array
    try {
      response = await send(isSigned ? path : this.#baseUrl + path, {
        method,
        headers: sent,
        signal: signal ? AbortSignal.any([signal, late]) : late,
        ...(body !== undefined && { body: JSON.stringify(body) }),
        ...(data !== undefined && { body: data as NonNullable<RequestInit['body']> }),
      })
      bytes = new Uint8Array(await response.arrayBuffer())
    } catch (cause) {
      signal?.throwIfAborted()
      if (late.aborted) throw new TimeoutError(`Bromate didn't answer within ${timeout} ms.`, { cause })
      throw hasGivenUp(cause)
        ? new TimeoutError("Bromate didn't answer in time.", { cause })
        : new ConnectionError(`Bromate can't be reached at ${this.#baseUrl}.`, { cause })
    }
    if (response.ok && answersWithBytes) return bytes
    const answer = read(new TextDecoder().decode(bytes))
    if (!response.ok) throw errorOf(response, answer.value)
    if (answer.isJson) return answer.value
    throw new BromateError(`${this.#baseUrl} answered with something else than JSON. Is it Bromate's API?`)
  }
}

/** The `fetch` of Node.js and that of Bun stop by themselves when nothing came for five minutes. */
const hasGivenUp = (error: unknown): boolean =>
  error instanceof Error && (/^(Headers)?TimeoutError$/.test(error.name) || hasGivenUp(error.cause))

const bytesOf = (data: string | ArrayBuffer) =>
  typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data)

const read = (text: string): { readonly isJson: boolean; readonly value: unknown } => {
  if (text === '') return { isJson: true, value: undefined }
  try {
    return { isJson: true, value: JSON.parse(text) }
  } catch {
    return { isJson: false, value: text }
  }
}

function errorOf({ status, headers }: Response, body: unknown): ApiError {
  const tag = typeof body === 'object' && body !== null && '_tag' in body ? body._tag : undefined
  const Class = typeof tag === 'string' && Object.hasOwn(errorClasses, tag) ? errorClasses[tag]! : ApiError
  return new Class(status, body, headers)
}

/** Whether to send a request again. One that makes something may have made it, unless Bromate says it didn't even look. */
function mayHelp(canRepeat: boolean, error: unknown): boolean {
  if (error instanceof ApiError && error.status === 429) return true
  const isPassing = error instanceof ConnectionError || (error instanceof ApiError && error.status >= 500)
  return isPassing && canRepeat
}

/** As long as Bromate asks for, or longer each time, and not the same for all who wait. */
function delayAfter(error: unknown, retries: number): number {
  const asked = error instanceof ApiError ? error.headers.get('retry-after') : null
  const seconds = asked === null ? Number.NaN : Number(asked)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1_000)
  return Math.min(LONGEST_DELAY, 500 * 2 ** retries) * (0.75 + Math.random() / 4)
}

function sleep(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const stop = () => {
      clearTimeout(timer)
      reject(signal!.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal?.addEventListener('abort', stop, { once: true })
  })
}

/** A path with ids in it. One that is empty, or goes up, would make it the path of something else. */
export function pathOf(parts: TemplateStringsArray, ...ids: ReadonlyArray<string>): string {
  const encoded = ids.map((id) => {
    if (typeof id !== 'string' || /^\.{0,2}$/.test(id)) throw new BromateError(`"${id}" is no id.`)
    return encodeURIComponent(id)
  })
  return String.raw({ raw: parts }, ...encoded)
}

/** What follows a path. Whatever is in the values arrives as it is. */
export const queryOf = (values: Readonly<Record<string, string>>): string => `?${new URLSearchParams(values)}`

/** Node.js, Bun and Deno ask an object by this how to print it. */
export const INSPECT: unique symbol = Symbol.for('nodejs.util.inspect.custom')

/** The same object, printed without some of its fields. It is no class, which could say so itself. */
export const withSecrets = <Value extends object>(
  value: Value,
  ...secrets: ReadonlyArray<keyof Value & string>
): Value => {
  const hidden = Object.fromEntries(secrets.map((name) => [name, '...']))
  return Object.defineProperty(value, INSPECT, { value: () => ({ ...value, ...hidden }) })
}

const POLL_EVERY = 2_000

/** Asks again until it is something else. */
export async function waitWhile<Value>(
  isWaiting: (value: Value) => boolean,
  ask: () => Promise<Value>,
  signal: AbortSignal | undefined,
): Promise<Value> {
  for (;;) {
    const value = await ask()
    if (!isWaiting(value)) return value
    await sleep(POLL_EVERY, signal)
  }
}
