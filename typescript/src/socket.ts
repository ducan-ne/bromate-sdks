import { WebSocket } from 'ws'

import { ConnectionError } from './errors.ts'

/** The WebSocket of Node.js closes on a compressed message above 4 MB, which a screenshot can be. */
const LARGEST_MESSAGE = 256 * 1024 * 1024

export type Connection = {
  /** Fails with why there is no connection. */
  readonly opened: Promise<void>
  readonly send: (text: string) => void
  readonly close: () => void
}

/** Connects to a session. `onClose` hears why there is no connection, or no longer. */
export function connect(
  url: string,
  onMessage: (text: string) => void,
  onClose: (why: string) => void,
): Connection {
  // Playwright expects that what a message sets off is done before the next.
  const socket = new WebSocket(url, { maxPayload: LARGEST_MESSAGE, allowSynchronousEvents: false })
  let problem: string | undefined
  const opened = new Promise<void>((resolve, reject) => {
    socket.on('open', () => resolve())
    socket.on('close', (code, reason) => {
      const why = problem ?? `${String(reason) || 'It was closed.'} (${code})`
      reject(new ConnectionError(why))
      // What waits for the connection hears of it first, as Puppeteer has no reason to show for one that closed.
      setImmediate(() => onClose(why))
    })
  })
  // It may be that nothing waits for it.
  opened.catch(() => undefined)
  socket.on('message', (data) => onMessage(String(data)))
  socket.on('error', ({ message }) => (problem ??= message))
  return { opened, send: (text) => socket.send(text), close: () => socket.close() }
}
