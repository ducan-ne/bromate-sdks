// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Page } from '../../sites.ts'

/** `account` is always the number that the account has in Gmail's address, as in /mail/u/1, and 0 unless given. */
export interface Gmail {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** What is in the inbox, the newest first. */
  list(options?: Paging): Promise<Threads>
  /** Searches mail, with what Gmail's search box takes: `from:ana is:unread has:attachment newer_than:7d`. */
  search(query: string, options?: Paging): Promise<Threads>
  /** A thread with all its messages. `html`: their bodies as they are, and not as Markdown without what they quote. */
  read(threadId: string, options?: { account?: number; html?: boolean }): Promise<Thread>
  /** Saves an attachment, as it is in a message, into a file of the session. */
  download(attachment: Attachment, path: string, options?: { account?: number }): Promise<void>
  /** Opens a thread in Gmail. The page it answers with is `page` from then on. */
  open(threadId: string, options?: { account?: number }): Promise<Page>
  /**
   * Changes: opens a draft, which is `page` from then on, for the user or you to go on with. Nothing is sent. What isn't sent may stay in
   * Gmail's drafts.
   */
  compose(draft?: Draft & { to?: string | string[]; subject?: string }): Promise<Page>
  /** Changes: opens a draft that answers a thread, as `compose` does. `all`: to everyone in it. */
  reply(threadId: string, draft?: Draft & { all?: boolean }): Promise<Page>
  /** Sends: a mail, with a text. */
  send(mail: Draft & { to: string | string[]; subject?: string }): Promise<SentMail>
  /** Sends: an answer to a thread, to who wrote last. `all`: to everyone in it. */
  sendReply(threadId: string, draft: Draft & { all?: boolean }): Promise<SentMail>
}

export interface Paging {
  account?: number
  /** How many threads, 50 at most, and 50 unless given. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  offset?: number
}

export interface Draft {
  account?: number
  cc?: string | string[]
  bcc?: string | string[]
  /** What it says, either as a text or as HTML. */
  text?: string
  html?: string
  /** False leaves out the signature that Gmail adds. */
  signature?: boolean
  /** The paths of files of the session, to attach. 25 MB in all at most. */
  files?: string[]
}

/** Who it went to, as Gmail had it. */
export interface SentMail {
  threadId: string
  from: string
  to: string[]
  cc: string[]
  bcc: string[]
  subject: string
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface Threads {
  threads: {
    threadId: string
    subject: string
    snippet: string
    /** Of the latest message. */
    date: string
    people: Person[]
    unread: boolean
  }[]
  /** The offset of those after these. Null: there are no more. */
  next: number | null
}

export interface Thread {
  threadId: string
  subject: string
  messages: {
    messageId: string
    date: string
    from: Person
    to: Person[]
    cc: Person[]
    subject: string
    body: string
    attachments: Attachment[]
  }[]
}

export interface Person {
  name: string
  email: string
}

export interface Attachment {
  filename: string
  type: string
  size: number
  url: string
  /** It is shown within the message, such as a picture. */
  inline: boolean
}
