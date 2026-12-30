/** What the SDK throws, whatever went wrong. */
export class BromateError extends Error {
  override readonly name: string = 'BromateError'
}

/** Bromate can't be reached, or the connection was lost before it answered. */
export class ConnectionError extends BromateError {
  override readonly name: string = 'ConnectionError'
}

/** Bromate didn't answer in time. */
export class TimeoutError extends ConnectionError {
  override readonly name = 'TimeoutError'
}

/** Bromate answered with an error. Those it documents have classes of their own. */
export class ApiError extends BromateError {
  override readonly name: string = 'ApiError'
  /** The status of the answer, such as 404. */
  readonly status: number
  /** What the answer said: the error as JSON, or text when it isn't JSON. */
  readonly body: unknown
  readonly headers: Headers

  constructor(status: number, body: unknown, headers: Headers) {
    super(messageIn(body, headers) ?? `Bromate answered with status ${status}.`)
    this.status = status
    this.body = body
    this.headers = headers
  }
}

function messageIn(body: unknown, headers: Headers): string | undefined {
  // Where the parts of a file are put, the API answers with a text. A page of something in between is none for people.
  if (typeof body === 'string' && headers.get('content-type')?.startsWith('text/plain')) return body
  return typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
    ? body.message
    : undefined
}
