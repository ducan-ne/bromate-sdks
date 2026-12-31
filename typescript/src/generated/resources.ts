// Made from the public API of Bromate. What is changed here is lost the next time.

import { ApiError } from '../errors.ts'
import {
  Client,
  INSPECT,
  pathOf,
  queryOf,
  waitWhile,
  withSecrets,
  type ClientOptions,
  type FileContent,
  type RequestOptions,
} from '../client.ts'
import type { SiteOptions } from '../sites.ts'
import { Transport } from '../transport.ts'
import { SiteFunctions } from './site-functions.ts'
import type {
  AskedRows,
  BrowserData,
  BrowserUpdate,
  ChangedRows,
  DownloadData,
  FoundRows,
  HandoffData,
  List,
  NewHandoff,
  NewRows,
  NewScrape,
  NewSession,
  NewSiteCall,
  NewUpload,
  ScrapedPage,
  SessionData,
  SessionFile,
  Site,
  SiteAnswer,
  SiteDescriptionData,
  SiteFunction,
  Upload,
  UpsertedRows,
} from './types.ts'

/** Work in the browsers of the people in your workspace, from your own programs. */
export class Bromate {
  readonly #client: Client
  /** The browsers of the people in your workspace, with their logins. */
  readonly browsers: Browsers
  /** A session is a program’s time in a browser. What it does there goes over `cdpUrl`. */
  readonly sessions: Sessions
  /** Functions that are built in for the sites you are signed in to, such as `gmail.list`. */
  readonly sites: Sites
  constructor(options?: ClientOptions) {
    this.#client = new Client(options)
    this.browsers = new Browsers(this.#client)
    this.sessions = new Sessions(this.#client)
    this.sites = new Sites(this.#client)
  }

  /**
   * Read a page.
   *
   * Opens the page in a tab of its own, reads it as the person sees it who uses the browser, with their
   * logins, and closes the tab. While it goes on it counts as one of the key’s sessions.
   *
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {PagesNotAllowedError} This key only calls functions of sites, and doesn’t work in pages.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   * @throws {BrowserNeededError} No browser was given, and there isn’t exactly one online that this key
   * may use.
   * @throws {BrowserIsPrivateError} The browser is private, so only devices that were let in at the
   * browser can work in it.
   * @throws {BrowserOfflineError} The browser isn’t connected to Bromate now.
   * @throws {PageNotReadError} The browser couldn’t read the page. `reason` says why.
   * @throws {TooManySessionsError} This key has as many sessions open as it may.
   */
  async scrape(body: NewScrape, options?: RequestOptions): Promise<ScrapedPage> {
    return await this.#client.request<ScrapedPage>('POST', '/v1/scrape', { ...options, body })
  }
}

/** The browsers of the people in your workspace, with their logins. */
export class Browsers {
  readonly #client: Client
  constructor(client: Client) {
    this.#client = client
  }

  /**
   * List browsers.
   *
   * The browsers this key may use, whether they are online or not.
   */
  async list(options?: RequestOptions): Promise<List<Browser>> {
    const { data } = await this.#client.request<List<BrowserData>>('GET', '/v1/browsers', options)
    return { data: data.map((each) => new Browser(this.#client, each)) }
  }

  /**
   * Get a browser.
   *
   * What it is called, whether it is online, and what you may do with it.
   *
   * @param id The browser’s id.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   */
  async get(id: string, options?: RequestOptions): Promise<Browser> {
    return new Browser(
      this.#client,
      await this.#client.request<BrowserData>('GET', pathOf`/v1/browsers/${id}`, options),
    )
  }

  /**
   * Rename or share a browser.
   *
   * Changes what is given, and leaves the rest. It takes `manage` access.
   *
   * @param id The browser’s id.
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   */
  async update(id: string, body: BrowserUpdate, options?: RequestOptions): Promise<Browser> {
    return new Browser(
      this.#client,
      await this.#client.request<BrowserData>('PATCH', pathOf`/v1/browsers/${id}`, { ...options, body }),
    )
  }

  /**
   * Remove a browser.
   *
   * Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect it again.
   * It takes `manage` access.
   *
   * @param id The browser’s id.
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   */
  async remove(id: string, options?: RequestOptions): Promise<void> {
    await this.#client.request<void>('DELETE', pathOf`/v1/browsers/${id}`, options)
  }
}

/** A browser that is connected to Bromate. */
export class Browser implements BrowserData {
  /** The browser’s id. */
  readonly id: string
  /** The member whose browser it is. */
  readonly ownerId: string
  /** What its owner calls it, such as “Work laptop”. */
  readonly name: string
  /** What the other members of the workspace may do with it. `null` keeps it to its owner. */
  readonly shared: 'view' | 'control' | null
  /** Whether it is connected to Bromate now. */
  readonly online: boolean
  /**
   * Whether it is private: only devices that were let in at the browser see it and work in it. Its owner
   * switches that in the extension.
   */
  readonly private: boolean
  /** When it was connected to Bromate first. */
  readonly createdAt: string
  /** When something about it changed last, such as its name or whether it is online. */
  readonly updatedAt: string
  /**
   * What you may do with it: `view` is to look, `control` to work in it too, and `manage` to rename,
   * share and remove it as well.
   */
  readonly access: 'view' | 'control' | 'manage'
  readonly #client: Client
  constructor(client: Client, data: BrowserData) {
    this.#client = client
    this.id = data.id
    this.ownerId = data.ownerId
    this.name = data.name
    this.shared = data.shared
    this.online = data.online
    this.private = data.private
    this.createdAt = data.createdAt
    this.updatedAt = data.updatedAt
    this.access = data.access
  }

  /**
   * Rename or share a browser.
   *
   * Changes what is given, and leaves the rest. It takes `manage` access.
   *
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   */
  update(body: BrowserUpdate, options?: RequestOptions): Promise<Browser> {
    return new Browsers(this.#client).update(this.id, body, options)
  }

  /**
   * Remove a browser.
   *
   * Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect it again.
   * It takes `manage` access.
   *
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   */
  remove(options?: RequestOptions): Promise<void> {
    return new Browsers(this.#client).remove(this.id, options)
  }
}

/** A session is a program’s time in a browser. What it does there goes over `cdpUrl`. */
export class Sessions {
  readonly #client: Client
  /** The files a program gets from pages: an invoice, an export, a picture. */
  readonly downloads: SessionsDownloads
  /**
   * The files that an agent’s scripts work on in the session. A program puts some there before, and gets
   * what came of it after.
   */
  readonly files: SessionsFiles
  /** What a program needs a person for: a login, a captcha, a decision. */
  readonly handoffs: SessionsHandoffs
  /**
   * The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first row of a
   * file has the names of its columns.
   */
  readonly tables: SessionsTables
  constructor(client: Client) {
    this.#client = client
    this.downloads = new SessionsDownloads(client)
    this.files = new SessionsFiles(client)
    this.handoffs = new SessionsHandoffs(client)
    this.tables = new SessionsTables(client)
  }

  /**
   * Start a session.
   *
   * Starts working in a browser. Connect to the `cdpUrl` of the session, and open pages there.
   *
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   * @throws {BrowserIsPrivateError} The browser is private, so only devices that were let in at the
   * browser can work in it.
   * @throws {BrowserOfflineError} The browser isn’t connected to Bromate now.
   * @throws {TooManySessionsError} This key has as many sessions open as it may.
   */
  async create(body: NewSession, options?: RequestOptions): Promise<Session> {
    return new Session(
      this.#client,
      await this.#client.request<SessionData>('POST', '/v1/sessions', { ...options, body }),
    )
  }

  /**
   * List sessions.
   *
   * The sessions this key started that aren’t over.
   */
  async list(options?: RequestOptions): Promise<List<Session>> {
    const { data } = await this.#client.request<List<SessionData>>('GET', '/v1/sessions', options)
    return { data: data.map((each) => new Session(this.#client, each)) }
  }

  /**
   * Get a session.
   *
   * Where to connect to it, and whether a program is there now.
   *
   * @param id The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  async get(id: string, options?: RequestOptions): Promise<Session> {
    return new Session(
      this.#client,
      await this.#client.request<SessionData>('GET', pathOf`/v1/sessions/${id}`, options),
    )
  }

  /**
   * End a session.
   *
   * Closes the tabs it opened, and disconnects the program.
   *
   * @param id The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  async end(id: string, options?: RequestOptions): Promise<void> {
    await this.#client.request<void>('DELETE', pathOf`/v1/sessions/${id}`, options)
  }
}

/**
 * A program’s time in a browser, with the tabs it opened. It is over when it is ended, and ten minutes
 * after the program disconnected or an agent’s last script in it.
 */
export class Session implements SessionData {
  /** The session’s id. */
  readonly id: string
  /** The browser it is in. */
  readonly browserId: string
  /** What it is for, which the members of the workspace see. */
  readonly title: string
  /** Whether a program is connected to it now. */
  readonly connected: boolean
  /** When it was started. */
  readonly createdAt: string
  /**
   * What to connect to with `connectOverCDP()` of Playwright, or `connect()` of Puppeteer. Whoever has it
   * can use the browser until the session is over, so keep it to yourself.
   */
  readonly cdpUrl: string
  /** The page where members of the workspace watch the session, and take over. */
  readonly viewerUrl: string
  readonly #client: Client
  constructor(client: Client, data: SessionData) {
    this.#client = client
    this.id = data.id
    this.browserId = data.browserId
    this.title = data.title
    this.connected = data.connected
    this.createdAt = data.createdAt
    this.cdpUrl = data.cdpUrl
    this.viewerUrl = data.viewerUrl
  }

  /** The files a program gets from pages: an invoice, an export, a picture. */
  get downloads(): SessionDownloads {
    return new SessionDownloads(this.#client, this.id)
  }

  /**
   * The files that an agent’s scripts work on in the session. A program puts some there before, and gets
   * what came of it after.
   */
  get files(): SessionFiles {
    return new SessionFiles(this.#client, this.id)
  }

  /** What a program needs a person for: a login, a captcha, a decision. */
  get handoffs(): SessionHandoffs {
    return new SessionHandoffs(this.#client, this.id)
  }

  /**
   * The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first row of a
   * file has the names of its columns.
   */
  get tables(): SessionTables {
    return new SessionTables(this.#client, this.id)
  }

  /**
   * End a session.
   *
   * Closes the tabs it opened, and disconnects the program.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  end(options?: RequestOptions): Promise<void> {
    return new Sessions(this.#client).end(this.id, options)
  }

  /**
   * A new connection for `connectOverCDP()` of Playwright, or `connect({ transport })` of Puppeteer. They
   * download and upload files with it as with a browser on this computer. With `cdpUrl` alone, the files
   * they download are empty. It needs Node.js or Bun.
   */
  transport(): Transport {
    return new Transport(this.cdpUrl, (id, options) => this.downloads.get(id, options))
  }

  /** Calls `end()` at the end of a block with `await using`. Being too late is no error. */
  async [Symbol.asyncDispose](): Promise<void> {
    await this.end().catch((error: unknown) => {
      if (!(error instanceof ApiError) || error.status !== 404) throw error
    })
  }

  /** What `console.log()` prints, and so what is in logs. Secrets are left out. */
  [INSPECT](): object {
    return { ...this, cdpUrl: '...' }
  }
}

/** The files a program gets from pages: an invoice, an export, a picture. */
export class SessionDownloads {
  readonly #client: Client
  readonly #sessionId: string
  constructor(client: Client, sessionId: string) {
    this.#client = client
    this.#sessionId = sessionId
  }

  /**
   * List downloads.
   *
   * The files that pages of the session downloaded, newest first. A download is there once Bromate has
   * its file, or it is clear that there won’t be one.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  list(options?: RequestOptions): Promise<List<Download>> {
    return new SessionsDownloads(this.#client).list(this.#sessionId, options)
  }

  /**
   * Get a download.
   *
   * Whether there is a file, and where to get it.
   *
   * @param id The download’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {DownloadNotFoundError} There is no such download in this session, or it isn’t over yet.
   */
  get(id: string, options?: RequestOptions): Promise<Download> {
    return new SessionsDownloads(this.#client).get(this.#sessionId, id, options)
  }
}

/**
 * The files that an agent’s scripts work on in the session. A program puts some there before, and gets
 * what came of it after.
 */
export class SessionFiles {
  readonly #client: Client
  readonly #sessionId: string
  constructor(client: Client, sessionId: string) {
    this.#client = client
    this.#sessionId = sessionId
  }

  /**
   * List files.
   *
   * The files of the session, in all of its folders, up to 10,000. What pages downloaded is in the
   * session’s downloads.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  list(options?: RequestOptions): Promise<List<SessionFile>> {
    return new SessionsFiles(this.#client).list(this.#sessionId, options)
  }

  /**
   * Read a file.
   *
   * Answers with what is in the file.
   *
   * @param path Where the file is, such as `/prices/shoes.csv`.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileNotFoundError} There is no such file in this session.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  read(path: string, options?: RequestOptions): Promise<Uint8Array<ArrayBuffer>> {
    return new SessionsFiles(this.#client).read(this.#sessionId, path, options)
  }

  /**
   * Write a file.
   *
   * Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1 GB: a
   * large one is sent in parts.
   *
   * @param path Where the file is, such as `/prices/shoes.csv`.
   * @param data What is to be in it. A text is written as UTF-8, and a `Blob` of a file on the disk is
   * read while it is sent.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  write(path: string, data: FileContent, options?: RequestOptions): Promise<void> {
    return new SessionsFiles(this.#client).write(this.#sessionId, path, data, options)
  }

  /**
   * Make an upload.
   *
   * Answers with where to put a file of up to 1 GB, in parts. Send each part with `PUT`, in any order.
   * The file is there once the last of them was answered. The addresses need no key, so you can give them
   * to whoever has the file: a web page, or `curl -T`.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  createUpload(body: NewUpload, options?: RequestOptions): Promise<Upload> {
    return new SessionsFiles(this.#client).createUpload(this.#sessionId, body, options)
  }

  /**
   * Delete a file.
   *
   * Deletes the file, or a folder with all that is in it.
   *
   * @param path Where the file is, such as `/prices/shoes.csv`.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileNotFoundError} There is no such file in this session.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  remove(path: string, options?: RequestOptions): Promise<void> {
    return new SessionsFiles(this.#client).remove(this.#sessionId, path, options)
  }
}

/** What a program needs a person for: a login, a captcha, a decision. */
export class SessionHandoffs {
  readonly #client: Client
  readonly #sessionId: string
  constructor(client: Client, sessionId: string) {
    this.#client = client
    this.#sessionId = sessionId
  }

  /**
   * Ask a person for help.
   *
   * Asks the members of the workspace to do something in the page the program used last. Stay connected,
   * and wait for the answer. A session has one handoff at a time: another one ends the one before.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {NoPageError} No program is connected to the session, or it has no page open.
   */
  create(body: NewHandoff, options?: RequestOptions): Promise<Handoff> {
    return new SessionsHandoffs(this.#client).create(this.#sessionId, body, options)
  }

  /**
   * Get a handoff.
   *
   * What came of it so far.
   *
   * @param id The handoff’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {HandoffNotFoundError} Nothing was asked with this id in this session.
   */
  get(id: string, options?: RequestOptions): Promise<Handoff> {
    return new SessionsHandoffs(this.#client).get(this.#sessionId, id, options)
  }
}

/**
 * The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first row of a
 * file has the names of its columns.
 */
export class SessionTables {
  readonly #client: Client
  readonly #sessionId: string
  constructor(client: Client, sessionId: string) {
    this.#client = client
    this.#sessionId = sessionId
  }

  /**
   * Add rows.
   *
   * Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column that is new
   * goes behind the others. What others write at the same time isn’t lost.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  append(body: NewRows, options?: RequestOptions): Promise<ChangedRows> {
    return new SessionsTables(this.#client).append(this.#sessionId, body, options)
  }

  /**
   * Find rows.
   *
   * Answers with the rows of a CSV or TSV file, or only with those that have the values you ask for, up
   * to 10,000. For all of a longer table, read the file.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileNotFoundError} There is no such file in this session.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  rows(body: AskedRows, options?: RequestOptions): Promise<FoundRows> {
    return new SessionsTables(this.#client).rows(this.#sessionId, body, options)
  }

  /**
   * Change or add rows.
   *
   * Changes the rows that have the same values in the `key` columns, and adds those that aren’t there.
   * Columns you leave out stay as they are. Doing it twice adds nothing twice.
   *
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  upsert(body: UpsertedRows, options?: RequestOptions): Promise<ChangedRows> {
    return new SessionsTables(this.#client).upsert(this.#sessionId, body, options)
  }
}

/** The files a program gets from pages: an invoice, an export, a picture. */
export class SessionsDownloads {
  readonly #client: Client
  constructor(client: Client) {
    this.#client = client
  }

  /**
   * List downloads.
   *
   * The files that pages of the session downloaded, newest first. A download is there once Bromate has
   * its file, or it is clear that there won’t be one.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  async list(sessionId: string, options?: RequestOptions): Promise<List<Download>> {
    const { data } = await this.#client.request<List<DownloadData>>(
      'GET',
      pathOf`/v1/sessions/${sessionId}/downloads`,
      options,
    )
    return { data: data.map((each) => new Download(each)) }
  }

  /**
   * Get a download.
   *
   * Whether there is a file, and where to get it.
   *
   * @param sessionId The session’s id.
   * @param id The download’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {DownloadNotFoundError} There is no such download in this session, or it isn’t over yet.
   */
  async get(sessionId: string, id: string, options?: RequestOptions): Promise<Download> {
    return new Download(
      await this.#client.request<DownloadData>(
        'GET',
        pathOf`/v1/sessions/${sessionId}/downloads/${id}`,
        options,
      ),
    )
  }
}

/** A file that a page of a session downloaded. */
export class Download implements DownloadData {
  /** The download’s id. Chrome calls it the guid, in its events about the download. */
  readonly id: string
  /** What the site calls the file. */
  readonly filename: string
  /** How many bytes it has. `null` without a file. */
  readonly size: number | null
  /**
   * Where to get the file, without a key, for an hour. Get the download again for a new one. `null`
   * without a file, and 30 days after it was downloaded.
   */
  readonly url: string | null
  /** Why there is no file, for a person to read. `null` when there is one. */
  readonly problem: string | null
  /** When it was downloaded. */
  readonly createdAt: string
  constructor(data: DownloadData) {
    this.id = data.id
    this.filename = data.filename
    this.size = data.size
    this.url = data.url
    this.problem = data.problem
    this.createdAt = data.createdAt
  }

  /** What `console.log()` prints, and so what is in logs. Secrets are left out. */
  [INSPECT](): object {
    return { ...this, url: '...' }
  }
}

/**
 * The files that an agent’s scripts work on in the session. A program puts some there before, and gets
 * what came of it after.
 */
export class SessionsFiles {
  readonly #client: Client
  constructor(client: Client) {
    this.#client = client
  }

  /**
   * List files.
   *
   * The files of the session, in all of its folders, up to 10,000. What pages downloaded is in the
   * session’s downloads.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   */
  async list(sessionId: string, options?: RequestOptions): Promise<List<SessionFile>> {
    return await this.#client.request<List<SessionFile>>(
      'GET',
      pathOf`/v1/sessions/${sessionId}/files`,
      options,
    )
  }

  /**
   * Read a file.
   *
   * Answers with what is in the file.
   *
   * @param sessionId The session’s id.
   * @param path Where the file is, such as `/prices/shoes.csv`.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileNotFoundError} There is no such file in this session.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async read(sessionId: string, path: string, options?: RequestOptions): Promise<Uint8Array<ArrayBuffer>> {
    return await this.#client.request<Uint8Array<ArrayBuffer>>(
      'GET',
      pathOf`/v1/sessions/${sessionId}/files/content` + queryOf({ path }),
      { ...options, answersWithBytes: true },
    )
  }

  /**
   * Write a file.
   *
   * Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1 GB: a
   * large one is sent in parts.
   *
   * @param sessionId The session’s id.
   * @param path Where the file is, such as `/prices/shoes.csv`.
   * @param data What is to be in it. A text is written as UTF-8, and a `Blob` of a file on the disk is
   * read while it is sent.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async write(sessionId: string, path: string, data: FileContent, options?: RequestOptions): Promise<void> {
    await this.#client.write(
      pathOf`/v1/sessions/${sessionId}/files/content` + queryOf({ path }),
      data,
      (size) => this.createUpload(sessionId, { path, size }, options),
      options,
    )
  }

  /**
   * Make an upload.
   *
   * Answers with where to put a file of up to 1 GB, in parts. Send each part with `PUT`, in any order.
   * The file is there once the last of them was answered. The addresses need no key, so you can give them
   * to whoever has the file: a web page, or `curl -T`.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async createUpload(sessionId: string, body: NewUpload, options?: RequestOptions): Promise<Upload> {
    return withSecrets(
      await this.#client.request<Upload>('POST', pathOf`/v1/sessions/${sessionId}/files/uploads`, {
        ...options,
        body,
        canRepeat: true,
      }),
      'urls',
    )
  }

  /**
   * Delete a file.
   *
   * Deletes the file, or a folder with all that is in it.
   *
   * @param sessionId The session’s id.
   * @param path Where the file is, such as `/prices/shoes.csv`.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileNotFoundError} There is no such file in this session.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async remove(sessionId: string, path: string, options?: RequestOptions): Promise<void> {
    await this.#client.request<void>(
      'DELETE',
      pathOf`/v1/sessions/${sessionId}/files/content` + queryOf({ path }),
      options,
    )
  }
}

/** What a program needs a person for: a login, a captcha, a decision. */
export class SessionsHandoffs {
  readonly #client: Client
  constructor(client: Client) {
    this.#client = client
  }

  /**
   * Ask a person for help.
   *
   * Asks the members of the workspace to do something in the page the program used last. Stay connected,
   * and wait for the answer. A session has one handoff at a time: another one ends the one before.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {NoPageError} No program is connected to the session, or it has no page open.
   */
  async create(sessionId: string, body: NewHandoff, options?: RequestOptions): Promise<Handoff> {
    return new Handoff(
      this.#client,
      sessionId,
      await this.#client.request<HandoffData>('POST', pathOf`/v1/sessions/${sessionId}/handoffs`, {
        ...options,
        body,
      }),
    )
  }

  /**
   * Get a handoff.
   *
   * What came of it so far.
   *
   * @param sessionId The session’s id.
   * @param id The handoff’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {HandoffNotFoundError} Nothing was asked with this id in this session.
   */
  async get(sessionId: string, id: string, options?: RequestOptions): Promise<Handoff> {
    return new Handoff(
      this.#client,
      sessionId,
      await this.#client.request<HandoffData>(
        'GET',
        pathOf`/v1/sessions/${sessionId}/handoffs/${id}`,
        options,
      ),
    )
  }
}

/** Something a program needs a person for, in the page it is in. */
export class Handoff implements HandoffData {
  /** The handoff’s id. */
  readonly id: string
  /**
   * `waiting` until someone says that it is `done`, or `declined`. `expired` when nobody did within ten
   * minutes, or the program disconnected.
   */
  readonly status: 'waiting' | 'done' | 'declined' | 'expired'
  /** What the person said about it. */
  readonly reason: string | null
  readonly #client: Client
  readonly #sessionId: string
  constructor(client: Client, sessionId: string, data: HandoffData) {
    this.#client = client
    this.#sessionId = sessionId
    this.id = data.id
    this.status = data.status
    this.reason = data.reason
  }

  /** Waits while its `status` is `waiting`, and answers with it as it is then. */
  async wait(options?: RequestOptions): Promise<Handoff> {
    if (this.status !== 'waiting') return this
    return waitWhile(
      ({ status }) => status === 'waiting',
      () => new SessionsHandoffs(this.#client).get(this.#sessionId, this.id, options),
      options?.signal,
    )
  }
}

/**
 * The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first row of a
 * file has the names of its columns.
 */
export class SessionsTables {
  readonly #client: Client
  constructor(client: Client) {
    this.#client = client
  }

  /**
   * Add rows.
   *
   * Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column that is new
   * goes behind the others. What others write at the same time isn’t lost.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async append(sessionId: string, body: NewRows, options?: RequestOptions): Promise<ChangedRows> {
    return await this.#client.request<ChangedRows>('POST', pathOf`/v1/sessions/${sessionId}/tables/rows`, {
      ...options,
      body,
    })
  }

  /**
   * Find rows.
   *
   * Answers with the rows of a CSV or TSV file, or only with those that have the values you ask for, up
   * to 10,000. For all of a longer table, read the file.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileNotFoundError} There is no such file in this session.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async rows(sessionId: string, body: AskedRows, options?: RequestOptions): Promise<FoundRows> {
    return await this.#client.request<FoundRows>('POST', pathOf`/v1/sessions/${sessionId}/tables/query`, {
      ...options,
      body,
      canRepeat: true,
    })
  }

  /**
   * Change or add rows.
   *
   * Changes the rows that have the same values in the `key` columns, and adds those that aren’t there.
   * Columns you leave out stay as they are. Doing it twice adds nothing twice.
   *
   * @param sessionId The session’s id.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {FileRefusedError} This can’t be done with the file. `reason` says why.
   */
  async upsert(sessionId: string, body: UpsertedRows, options?: RequestOptions): Promise<ChangedRows> {
    return await this.#client.request<ChangedRows>('PUT', pathOf`/v1/sessions/${sessionId}/tables/rows`, {
      ...options,
      body,
    })
  }
}

/** Functions that are built in for the sites you are signed in to, such as `gmail.list`. */
export class Sites extends SiteFunctions {
  readonly #client: Client
  constructor(client: Client) {
    super(client)
    this.#client = client
  }

  /**
   * List sites.
   *
   * The sites that functions are built in for, with what this key may do on each.
   */
  async list(options?: RequestOptions): Promise<List<Site>> {
    return await this.#client.request<List<Site>>('GET', '/v1/sites', options)
  }

  /**
   * Get a site.
   *
   * A site with its functions: what each does, and the JSON Schemas of what it takes and of what it
   * answers with.
   *
   * @param site What the site is called here.
   * @throws {SiteFunctionNotFoundError} There is no such site, or it has no such function. `message` has
   * the names there are.
   */
  async get(site: string, options?: RequestOptions): Promise<SiteDescription> {
    return new SiteDescription(
      await this.#client.request<SiteDescriptionData>('GET', pathOf`/v1/sites/${site}`, options),
    )
  }

  /**
   * Call a function of a site.
   *
   * Does one thing on a site as the person who uses the browser, with their login there, and answers with
   * what came of it. The browser asks the site as the site’s own pages do. It needs no session first.
   *
   * @param site What the site is called here.
   * @param name What the function of the site is called.
   * @throws {WrongArgumentsError} The function doesn’t take what is in `args`. `message` says why.
   * @throws {NotAllowedError} You see the browser, and may not do this with it.
   * @throws {SiteNotAllowedError} This key may not do that on the site.
   * @throws {SiteFunctionNotFoundError} There is no such site, or it has no such function. `message` has
   * the names there are.
   * @throws {BrowserNotFoundError} There is no such browser, or you don’t see it.
   * @throws {SessionNotFoundError} The session is over, or another key opened it.
   * @throws {BrowserNeededError} No browser was given, and there isn’t exactly one online that this key
   * may use.
   * @throws {BrowserIsPrivateError} The browser is private, so only devices that were let in at the
   * browser can work in it.
   * @throws {BrowserOfflineError} The browser isn’t connected to Bromate now.
   * @throws {SessionInUseError} A program is connected to the session over CDP.
   * @throws {NotSignedInError} Nobody is signed in to the site in this browser.
   * @throws {CallStoppedError} A person stopped it or works there now, it took too long, or the browser
   * went away. Nothing was sent or changed.
   * @throws {AlreadyCalledError} A call with the same `callKey` was made before, and did what it was to
   * do. Nothing was done this time.
   * @throws {MaybeSentError} It isn’t known whether the site did it. Don’t send this again before you
   * looked, or it may be done twice.
   * @throws {NeedsConfirmationError} It would send something, and this key has to ask a person first.
   * Nothing was sent. After a yes, send the same again with `confirmed`.
   * @throws {TooManySessionsError} This key has as many sessions open as it may.
   * @throws {SiteFailedError} The site refused, or answered with something else than expected.
   */
  async call(site: string, name: string, body: NewSiteCall, options?: RequestOptions): Promise<SiteAnswer> {
    return await this.#client.request<SiteAnswer>('POST', pathOf`/v1/sites/${site}/${name}`, {
      ...options,
      body,
      takesMinutes: true,
    })
  }

  /**
   * The same functions, called where this says: in one browser or session, or as confirmed by a person.
   * For example `sites.with({ browserId }).gmail.list()`.
   */
  with(options: SiteOptions): SiteFunctions {
    return new SiteFunctions(this.#client, options)
  }
}

/** A site with its functions. */
export class SiteDescription implements SiteDescriptionData {
  /** What the site is called here. */
  readonly name: string
  /** What people call it. */
  readonly title: string
  /**
   * What this key may do there. Each allows what comes before it as well: `none`, `read`, `change` what
   * only the user sees, `ask` to send something to others once a person said yes, and `send`.
   */
  readonly access: 'none' | 'read' | 'change' | 'ask' | 'send'
  /** What is true of all of its functions, such as how things are called there. */
  readonly about: string
  /** Its functions. */
  readonly functions: ReadonlyArray<SiteFunction>
  constructor(data: SiteDescriptionData) {
    this.name = data.name
    this.title = data.title
    this.access = data.access
    this.about = data.about
    this.functions = data.functions
  }
}
