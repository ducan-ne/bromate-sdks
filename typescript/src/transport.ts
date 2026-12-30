import { BromateError } from './errors.ts'
import type { Folder } from './files.ts'
import { answerTo, type AskPage, errorOf, LocalFiles, type Message } from './local-files.ts'
import type { Connection } from './socket.ts'

/** Gives the address and the name of a downloaded file. */
type FindFile = (
  id: string,
  options: { readonly signal: AbortSignal },
) => Promise<{ readonly url: string | null; readonly filename: string }>

/**
 * A connection to a session, for `connectOverCDP()` of Playwright or `connect()` of Puppeteer. Files that they download or upload are
 * on this computer, as they take the browser to be here.
 */
export class Transport {
  onmessage?: (message: any) => void
  onclose?: (reason?: string) => void

  readonly #connection: Promise<Connection>
  readonly #findFile: FindFile
  readonly #files = new LocalFiles({
    send: (command) => this.#post(command),
    tell: (message, text) => this.#deliver(message, text),
    save: (folder, id) => this.#save(folder, id),
    choose: upload,
  })
  /** Puppeteer speaks in text, and Playwright in objects. */
  #inText = false
  readonly #saved = new Map<string, Promise<void>>()

  constructor(cdpUrl: string, findFile: FindFile) {
    this.#findFile = findFile
    const onClose = (why: string) => {
      this.#files.close()
      this.onclose?.(why)
    }
    // The rest of the SDK also runs where there are no sockets and files of Node.js.
    this.#connection = import('./socket.ts').then(({ connect }) =>
      connect(cdpUrl, (text) => this.#files.receive(text), onClose),
    )
    this.#connection.catch((error: unknown) => onClose(String(error)))
  }

  send(message: object | string): void {
    this.#inText = typeof message === 'string'
    this.#files.send((typeof message === 'string' ? JSON.parse(message) : message) as Message)
  }

  close(): void {
    this.#connection.then(({ close }) => close()).catch(() => undefined)
  }

  /** Sends a command once there is a connection, or answers it with why there is none. */
  #post(command: Message): void {
    const text = JSON.stringify(command)
    this.#connection
      .then(({ opened, send }) => opened.then(() => send(text)))
      .catch((error: unknown) => this.#deliver(answerTo(command, { error: errorOf(error) })))
  }

  #deliver(message: Message, text?: string): void {
    this.onmessage?.(this.#inText ? (text ?? JSON.stringify(message)) : message)
  }

  /** Each file is there once, however many sessions of the connection are told of it. */
  #save(folder: Folder, id: string): Promise<void> {
    const saved = this.#saved.get(id) ?? this.#download(folder, id)
    this.#saved.set(id, saved)
    return saved
  }

  async #download(folder: Folder, id: string): Promise<void> {
    const { closed: signal } = this.#files
    const { url, filename } = await this.#findFile(id, { signal })
    if (url === null) throw new BromateError('There is no file.')
    const { ok, status, body } = await fetch(url, { signal })
    if (!ok || body === null) throw new BromateError(`Bromate answered ${status} for the file.`)
    const { save } = await import('./files.ts')
    await save(folder, { id, filename }, body)
  }
}

/** Puts the files together in the page, piece by piece. */
async function upload(ask: AskPage, input: string, paths: ReadonlyArray<string>): Promise<void> {
  const run = async (objectId: string, declaration: string, ...args: ReadonlyArray<object>) => {
    const given = { objectId, functionDeclaration: declaration, arguments: args }
    const { result, exceptionDetails } = (await ask('Runtime.callFunctionOn', given)) as {
      readonly result: { readonly objectId?: string }
      readonly exceptionDetails?: { readonly exception?: { readonly description?: string } }
    }
    if (exceptionDetails)
      throw new BromateError(`The files could not be set: ${exceptionDetails.exception?.description}`)
    return result.objectId!
  }
  const files = await run(input, 'function () { return [] }')
  try {
    const { about, pieces } = await import('./files.ts')
    for (const path of paths) {
      await run(files, ADD_FILE, { value: await about(path) })
      for await (const piece of pieces(path)) await run(files, ADD_PIECE, { value: piece })
    }
    await run(input, SET_FILES, { objectId: files })
  } finally {
    await ask('Runtime.releaseObject', { objectId: files }).catch(() => undefined)
  }
}

// These run in the page, where the list of files is `this` of the first two, and the `<input>` of the last.
const ADD_FILE = 'function (about) { this.push({ about, pieces: [] }) }'
const ADD_PIECE = `function (piece) {
  this.at(-1).pieces.push(Uint8Array.from(atob(piece), (character) => character.charCodeAt(0)))
}`
const SET_FILES = `function (files) {
  const list = new DataTransfer()
  for (const { about, pieces } of files) list.items.add(new File(pieces, about.name, about))
  this.files = list.files
  this.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  this.dispatchEvent(new Event('change', { bubbles: true }))
}`
