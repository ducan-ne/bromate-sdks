// Made from the public API of Bromate. What is changed here is lost the next time.

/** Which rows of a table to answer with. */
export interface AskedRows {
  /** Where the CSV or TSV file is, such as `/workspace/prices.csv`. */
  readonly path: string
  /** Only rows that have all of these values, by the names of their columns. */
  readonly where?: Readonly<Record<string, string | number | boolean | null>> | undefined
  /** How many rows to answer with at most. 10,000 by default, which is the most. */
  readonly limit?: number | undefined
}

/** Browser as the API sends it. */
export interface BrowserData {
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
}

/** What to change about a browser. */
export interface BrowserUpdate {
  /** What to call it, in up to 100 characters. */
  readonly name?: string | undefined
  /** What the other members of the workspace may do with it. `null` keeps it to its owner. */
  readonly shared?: 'view' | 'control' | null | undefined
}

/** What came of a change to a table. */
export interface ChangedRows {
  /** How many rows are new. */
  readonly added: number
  /** How many rows were there and are different now. */
  readonly updated: number
}

/** Download as the API sends it. */
export interface DownloadData {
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
}

/** Rows of a table. */
export interface FoundRows {
  /**
   * The rows in the order of the file, each with its values by the names of their columns. All are texts,
   * as they are in the file.
   */
  readonly rows: ReadonlyArray<Readonly<Record<string, string>>>
  /** Whether the table has more rows like these. */
  readonly more: boolean
}

/** Handoff as the API sends it. */
export interface HandoffData {
  /** The handoff’s id. */
  readonly id: string
  /**
   * `waiting` until someone says that it is `done`, or `declined`. `expired` when nobody did within ten
   * minutes, or the program disconnected.
   */
  readonly status: 'waiting' | 'done' | 'declined' | 'expired'
  /** What the person said about it. */
  readonly reason: string | null
}

/** What a person is asked to do. */
export interface NewHandoff {
  /**
   * What is to be done, for the person who reads it, such as “Sign in to your bank”. It has up to 1,000
   * characters.
   */
  readonly message: string
}

/** What to add to a table. */
export interface NewRows {
  /** Where the CSV or TSV file is, such as `/workspace/prices.csv`. */
  readonly path: string
  /**
   * The rows, each with its values by the names of their columns: a text, a number, a yes or no, or null
   * for nothing. Up to 10,000 at once.
   */
  readonly rows: ReadonlyArray<Readonly<Record<string, string | number | boolean | null>>>
}

/** Which page to read, and what to answer with. */
export interface NewScrape {
  /** The page to read, with `https://` or `http://`. */
  readonly url: string
  /** The browser to read it in. It can be left out while only one that this key may use is online. */
  readonly browserId?: string | undefined
  /**
   * What to answer with: `markdown`, which it is when nothing is said, `html` without what isn’t content,
   * `rawHtml` as the page has it, the `links` of the page, and a `screenshot` of all of it.
   */
  readonly formats?: ReadonlyArray<'markdown' | 'html' | 'rawHtml' | 'links' | 'screenshot'> | undefined
  /**
   * Whether `markdown` and `html` leave out what is around the content, such as menus and footers. It is
   * `true` when nothing is said.
   */
  readonly onlyMainContent?: boolean | undefined
  /**
   * What has to be in the page before it is read, as a selector of Playwright: `.price`, or `text=In
   * stock`.
   */
  readonly waitFor?: string | undefined
  /** How long it may take, in milliseconds. It is 30000 when nothing is said, and 50000 at most. */
  readonly timeout?: number | undefined
}

/** Which browser to work in, and what for. */
export interface NewSession {
  /** The browser to work in. */
  readonly browserId: string
  /** What it is for, in up to 100 characters. The members of the workspace see it. */
  readonly title?: string | undefined
}

/** What to give a function of a site, and where to call it. */
export interface NewSiteCall {
  /** What the function takes, in the order in which it takes it. Leave it out for nothing. */
  readonly args?: ReadonlyArray<unknown> | undefined
  /**
   * The browser whose logins it works with. It can be left out while only one that this key may use is
   * online.
   */
  readonly browserId?: string | undefined
  /**
   * The session to do it in, whose files the function finds. Without it, all calls of this key in a
   * browser share a session, which ends ten minutes after the last one.
   */
  readonly sessionId?: string | undefined
  /**
   * Whether a person said yes to this call. It takes that to send something with a key that has to ask
   * first.
   */
  readonly confirmed?: boolean | undefined
  /**
   * A text of your own for this one call, such as a UUID, so that you can make it again when no answer
   * came. For a day, a function that changes or sends something does so once for each key: while the
   * first call goes on, the second waits for its answer, and after that it is refused with
   * `AlreadyCalled`. After an error that says that nothing was done, the same key can be used again. What
   * only reads takes no notice of it.
   */
  readonly callKey?: string | undefined
}

/** Which file is to come. */
export interface NewUpload {
  /** Where the file is, such as `/prices/shoes.csv`. */
  readonly path: string
  /** How many bytes the file has, up to 1 GB. */
  readonly size: number
}

/** A link of a page. */
export interface ScrapedLink {
  /** Where it leads. */
  readonly url: string
  /** What it says. It is empty when it says nothing. */
  readonly text: string
}

/** What a page had to say. Bromate doesn’t keep it. */
export interface ScrapedPage {
  /** The browser it was read in. */
  readonly browserId: string
  /** Where the page is, after the site sent the browser elsewhere. */
  readonly url: string
  /**
   * What the site answered with: `200`, or `404` with the page it has for that. `null` when it isn’t
   * known, as for a page the browser had already.
   */
  readonly statusCode: number | null
  /** The title of the page. It is empty when it has none. */
  readonly title: string
  /** What the page says it is about. */
  readonly description: string | null
  /** The language the page says it is in, such as `en` or `pt-BR`. */
  readonly language: string | null
  /** What the page says, as Markdown. Only there when it was asked for. */
  readonly markdown?: string | undefined
  /** What the page says, as HTML without scripts, styles and classes. Only there when it was asked for. */
  readonly html?: string | undefined
  /**
   * The HTML of the page as it was when it was read, with everything in it. Only there when it was asked
   * for.
   */
  readonly rawHtml?: string | undefined
  /** Where the page leads to, each address once. Only there when it was asked for. */
  readonly links?: ReadonlyArray<ScrapedLink> | undefined
  /** A picture of the whole page, as a JPEG in base64. Only there when it was asked for. */
  readonly screenshot?: string | undefined
}

/** Session as the API sends it. */
export interface SessionData {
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
}

/** A file of a session. */
export interface SessionFile {
  /** Where it is, such as `/prices/shoes.csv`. */
  readonly path: string
  /** How many bytes it has. */
  readonly size: number
  /** When it was last written. */
  readonly changedAt: string
}

/** A site that functions are built in for. */
export interface Site {
  /** What the site is called here. */
  readonly name: string
  /** What people call it. */
  readonly title: string
  /**
   * What this key may do there. Each allows what comes before it as well: `none`, `read`, `change` what
   * only the user sees, `ask` to send something to others once a person said yes, and `send`.
   */
  readonly access: 'none' | 'read' | 'change' | 'ask' | 'send'
}

/** What came of a call. */
export interface SiteAnswer {
  /** The browser it was done in. */
  readonly browserId: string
  /** The session it was done in. Files that the function saved are among its files. */
  readonly sessionId: string
  /**
   * What the function answered. For one that opens a page it is an object with its `url`, and the page
   * stays open in the session.
   */
  readonly result: unknown
}

/** SiteDescription as the API sends it. */
export interface SiteDescriptionData {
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
}

/** A function of a site. */
export interface SiteFunction {
  /** What the function is called. */
  readonly name: string
  /** What it does at most: `read`, `change` what only the user sees, or `send` something to others. */
  readonly level: 'read' | 'change' | 'send'
  /** What it does. */
  readonly about: string
  /** What goes into `args`, in this order. */
  readonly takes: ReadonlyArray<SiteParameter>
  /**
   * The JSON Schema of `result`. An answer may have more than it says, as functions learn to tell more.
   * Null: the function answers with nothing.
   */
  readonly answers: Readonly<Record<string, unknown>> | null
}

/** What a function takes at one place of `args`. */
export interface SiteParameter {
  /** What it is called. */
  readonly name: string
  /** Whether it has to be given. */
  readonly required: boolean
  /** Its JSON Schema. */
  readonly schema: Readonly<Record<string, unknown>>
}

/** Where to put a file, in parts. */
export interface Upload {
  /** How many bytes of the file to put at each address. The last one gets the rest. */
  readonly partSize: number
  /** One address for each part, in order. They work for an hour. */
  readonly urls: ReadonlyArray<string>
}

/** What a table is to have in it. */
export interface UpsertedRows {
  /** Where the CSV or TSV file is, such as `/workspace/prices.csv`. */
  readonly path: string
  /** The columns by which a row is known. Every row needs a value for each of them. */
  readonly key: ReadonlyArray<string>
  /**
   * The rows, each with its values by the names of their columns: a text, a number, a yes or no, or null
   * for nothing. Up to 10,000 at once.
   */
  readonly rows: ReadonlyArray<Readonly<Record<string, string | number | boolean | null>>>
}

/**
 * A call with the same `callKey` was made before, and did what it was to do. Nothing was done this
 * time.
 */
export interface AlreadyCalled {
  readonly _tag: 'AlreadyCalled'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The browser is private, so only devices that were let in at the browser can work in it. */
export interface BrowserIsPrivate {
  readonly _tag: 'BrowserIsPrivate'
  /** The browser’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** No browser was given, and there isn’t exactly one online that this key may use. */
export interface BrowserNeeded {
  readonly _tag: 'BrowserNeeded'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** There is no such browser, or you don’t see it. */
export interface BrowserNotFound {
  readonly _tag: 'BrowserNotFound'
  /** The browser’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The browser isn’t connected to Bromate now. */
export interface BrowserOffline {
  readonly _tag: 'BrowserOffline'
  /** The browser’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/**
 * A person stopped it or works there now, it took too long, or the browser went away. Nothing was sent
 * or changed.
 */
export interface CallStopped {
  readonly _tag: 'CallStopped'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** There is no such download in this session, or it isn’t over yet. */
export interface DownloadNotFound {
  readonly _tag: 'DownloadNotFound'
  /** The download’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** There is no such file in this session. */
export interface FileNotFound {
  readonly _tag: 'FileNotFound'
  /** Where the file is, such as `/prices/shoes.csv`. */
  readonly path: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** This can’t be done with the file. `reason` says why. */
export interface FileRefused {
  readonly _tag: 'FileRefused'
  /** Where the file is, such as `/prices/shoes.csv`. */
  readonly path: string
  /**
   * `is_folder`: there is a folder at this path. `not_in_folder`: a part of the path is a file.
   * `bad_path`: no file can have this path. `too_large`: a file has 1 GB at most, and one that is written
   * in one request 25 MB. A table has 10 MB at most, unless rows are only added. `no_room`: the session
   * has 5 GB of files. `read_only`: what pages downloaded can’t be changed. `not_allowed`: this key may
   * not use the files of the workspace, which are in `/workspace`. `no_table`: the name of a table ends
   * with `.csv` or `.tsv`, and it is in UTF-8. `column_twice`: two columns of the table have the same
   * name. `busy`: others keep changing the file. Nothing was written, so try again.
   */
  readonly reason:
    | 'is_folder'
    | 'not_in_folder'
    | 'bad_path'
    | 'too_large'
    | 'no_room'
    | 'read_only'
    | 'not_allowed'
    | 'no_table'
    | 'column_twice'
    | 'busy'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** Nothing was asked with this id in this session. */
export interface HandoffNotFound {
  readonly _tag: 'HandoffNotFound'
  /** The handoff’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** Something in the request is missing or wrong. `message` says what. */
export interface InvalidRequest {
  readonly _tag: 'InvalidRequest'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/**
 * It isn’t known whether the site did it. Don’t send this again before you looked, or it may be done
 * twice.
 */
export interface MaybeSent {
  readonly _tag: 'MaybeSent'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/**
 * It would send something, and this key has to ask a person first. Nothing was sent. After a yes, send
 * the same again with `confirmed`.
 */
export interface NeedsConfirmation {
  readonly _tag: 'NeedsConfirmation'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** No program is connected to the session, or it has no page open. */
export interface NoPage {
  readonly _tag: 'NoPage'
  /** The session’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** You see the browser, and may not do this with it. */
export interface NotAllowed {
  readonly _tag: 'NotAllowed'
  /** The access it takes. */
  readonly needs: 'view' | 'control' | 'manage'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** Nobody is signed in to the site in this browser. */
export interface NotSignedIn {
  readonly _tag: 'NotSignedIn'
  /** What the site is called here. */
  readonly site: string
  /** Where to sign in, in this browser. */
  readonly url: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The browser couldn’t read the page. `reason` says why. */
export interface PageNotRead {
  readonly _tag: 'PageNotRead'
  /**
   * `unreachable`: the browser didn’t get to the site. `timeout`: the page, or what to wait for, didn’t
   * come in time. `not_a_page`: it is a file, such as a PDF. `too_large`: there is more than fits into an
   * answer. `stopped`: a person stopped it, or the browser went offline.
   */
  readonly reason: 'unreachable' | 'timeout' | 'not_a_page' | 'too_large' | 'stopped'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** This key only calls functions of sites, and doesn’t work in pages. */
export interface PagesNotAllowed {
  readonly _tag: 'PagesNotAllowed'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** A program is connected to the session over CDP. */
export interface SessionInUse {
  readonly _tag: 'SessionInUse'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The session is over, or another key opened it. */
export interface SessionNotFound {
  readonly _tag: 'SessionNotFound'
  /** The session’s id. */
  readonly id: string
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The site refused, or answered with something else than expected. */
export interface SiteFailed {
  readonly _tag: 'SiteFailed'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** There is no such site, or it has no such function. `message` has the names there are. */
export interface SiteFunctionNotFound {
  readonly _tag: 'SiteFunctionNotFound'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** This key may not do that on the site. */
export interface SiteNotAllowed {
  readonly _tag: 'SiteNotAllowed'
  /** What the site is called here. */
  readonly site: string
  /**
   * What the key would have to be allowed there: to `read`, to `change` what only the user sees, or to
   * `send` something to others.
   */
  readonly needs: 'read' | 'change' | 'send'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** This key has as many sessions open as it may. */
export interface TooManySessions {
  readonly _tag: 'TooManySessions'
  /** How many it may have open at a time. */
  readonly limit: number
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The key is missing or wrong, or it was removed. */
export interface Unauthorized {
  readonly _tag: 'Unauthorized'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** The function doesn’t take what is in `args`. `message` says why. */
export interface WrongArguments {
  readonly _tag: 'WrongArguments'
  /** What is wrong, for a person to read. */
  readonly message: string
}

/** What a list answers with. */
export interface List<Item> {
  readonly data: ReadonlyArray<Item>
}
