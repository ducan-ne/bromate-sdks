import { BromateError } from './errors.ts'
import type { Folder } from './files.ts'

export type Message = {
  readonly id?: number
  readonly method?: string
  readonly params?: Readonly<Record<string, unknown>>
  readonly sessionId?: string
  readonly result?: Readonly<Record<string, unknown>>
  readonly error?: { readonly message: string }
}

/** Sends a command of our own to a page, and has the answer. */
export type AskPage = (
  method: string,
  params: Readonly<Record<string, unknown>>,
) => Promise<Readonly<Record<string, unknown>>>

export type Uses = {
  /** Sends a command to the browser. */
  readonly send: (command: Message) => void
  /** Tells the program something. `text`: the same, as it came. */
  readonly tell: (message: Message, text?: string) => void
  /** Settles once a file that was downloaded is in the folder. */
  readonly save: (folder: Folder, id: string) => Promise<void>
  /** Gives an `<input>` what is in files of this computer. */
  readonly choose: (ask: AskPage, input: string, paths: ReadonlyArray<string>) => Promise<void>
}

/** Our own commands are counted from here. Libraries begin at 1. */
const FIRST_ID = 1_000_000_000

/**
 * Stands between a program that speaks CDP, such as Playwright, and a browser that is somewhere else. The program takes it to be on
 * this computer: it looks on the disk for what that downloads, and names the files to upload by their paths. So the first are brought
 * here before it looks, and what is in the others is sent. A program that doesn't say where it wants its downloads has the browser read
 * them where they are, by the path that the browser tells.
 */
export class LocalFiles {
  #folder: Folder | undefined
  /** What the browser downloaded, on its own computer. */
  readonly #inBrowser = new Set<string>()
  readonly #waiting = new Map<number, (answer: Message) => void>()
  #nextId = FIRST_ID
  readonly #closed = new AbortController()

  constructor(private readonly uses: Uses) {}

  /** Where the program wants its downloads, once it said so. */
  get folder(): Folder | undefined {
    return this.#folder
  }
  get closed(): AbortSignal {
    return this.#closed.signal
  }

  /** A command of the program. */
  send(command: Message): void {
    const { method, params } = command
    if (
      method === 'DOM.setFileInputFiles' &&
      Array.isArray(params?.['files']) &&
      params['files'].length > 0 &&
      !params['files'].every((path) => this.#inBrowser.has(path))
    ) {
      void this.#answer(command, this.#choose(command, params['files'] as ReadonlyArray<string>))
      return
    }
    if (method !== 'Browser.setDownloadBehavior') return this.uses.send(command)
    this.#folder = folderOf(params)
    // Puppeteer doesn't ask to hear of downloads, and then nothing says when there is a file to get.
    this.uses.send(this.#folder ? { ...command, params: { ...params, eventsEnabled: true } } : command)
  }

  /** What the browser said. */
  receive(text: string): void {
    const message = JSON.parse(text) as Message
    const { id, method, params } = message
    const waiting = id === undefined ? undefined : this.#waiting.get(id)
    if (waiting) return waiting(message)
    if (method !== 'Browser.downloadProgress' || params?.['state'] !== 'completed')
      return this.uses.tell(message, text)
    const { filePath, ...told } = params
    if (this.#folder)
      // Where the browser has it is no path of this computer.
      return void this.uses.save(this.#folder, String(params['guid'])).then(
        () => this.uses.tell({ ...message, params: told }),
        () => this.uses.tell({ ...message, params: { ...told, state: 'canceled' } }),
      )
    if (typeof filePath === 'string') this.#inBrowser.add(filePath)
    this.uses.tell(message, text)
  }

  /** The connection is over, and nothing answers any more. */
  close(): void {
    this.#closed.abort(new BromateError('The connection closed.'))
  }

  #ask(method: string, params: Message['params'] & {}, sessionId: string | undefined) {
    const id = this.#nextId++
    const { signal } = this.#closed
    return new Promise<Message>((resolve, reject) => {
      signal.throwIfAborted()
      this.#waiting.set(id, resolve)
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      this.uses.send({ id, method, params, ...(sessionId !== undefined && { sessionId }) })
    })
      .finally(() => this.#waiting.delete(id))
      .then(({ result, error }) => {
        if (error) throw new BromateError(error.message)
        return result!
      })
  }

  /** Answers a command as the browser would, once the work is done. */
  async #answer(command: Message, work: Promise<void>): Promise<void> {
    const outcome = await work.then(
      () => ({ result: {} }),
      (error: unknown) => ({ error: errorOf(error) }),
    )
    this.uses.tell(answerTo(command, outcome))
  }

  async #choose({ params, sessionId }: Message, paths: ReadonlyArray<string>): Promise<void> {
    const ask: AskPage = (method, asked) => this.#ask(method, asked, sessionId)
    const { nodeId, backendNodeId, objectId } = params!
    if (typeof objectId === 'string') return this.uses.choose(ask, objectId, paths)
    const node = backendNodeId === undefined ? { nodeId } : { backendNodeId }
    const { object } = await ask('DOM.resolveNode', node)
    await this.uses.choose(ask, (object as { readonly objectId: string }).objectId, paths)
  }
}

export const answerTo = (
  { id, sessionId }: Message,
  outcome: Pick<Message, 'result' | 'error'>,
): Message => ({
  ...(id !== undefined && { id }),
  ...(sessionId !== undefined && { sessionId }),
  ...outcome,
})

export const errorOf = (error: unknown) => ({
  code: -32000,
  message: error instanceof Error ? error.message : String(error),
})

function folderOf(params: Message['params']): Folder | undefined {
  const path = params?.['downloadPath']
  const behavior = params?.['behavior']
  if (typeof path !== 'string' || (behavior !== 'allow' && behavior !== 'allowAndName')) return undefined
  return { path, byId: behavior === 'allowAndName' }
}
