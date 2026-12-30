// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Page } from '../../sites.ts'

/**
 * `workspace` is always its id, domain or name, and the one that the user was in last unless given.
 * A channel is given by its id, or as `#name` when the user is in it. Direct messages are channels too, and go by their id.
 */
export interface Slack {
  /** The workspaces that the browser is signed in to. */
  workspaces(): Promise<Workspace[]>
  /** Channels, groups and direct messages that the user is in. `query`: a part of the name, or of what the channel is about. */
  channels(options?: {
    workspace?: string
    query?: string
    limit?: number
    after?: string
  }): Promise<Channels>
  /** Where there is something that the user hasn't read. */
  unread(options?: { workspace?: string }): Promise<Unread>
  /**
   * The latest messages of a channel, without the replies in threads. An answer goes from old to new, and `after` goes on with
   * those before them. `since`: only what came after this time or `ts`, such as `lastRead`. `limit`: 200 at most.
   */
  messages(
    channel: string,
    options?: { workspace?: string; limit?: number; after?: string; since?: string },
  ): Promise<Messages>
  /** A message and the replies to it, from old to new. `ts`: that of the message, which replies have as `threadTs`. */
  thread(
    channel: string,
    ts: string,
    options?: { workspace?: string; limit?: number; after?: string },
  ): Promise<Messages>
  /** Searches messages, with what Slack's search box takes: `from:@ana in:#general has:link after:2025-01-31`. `limit`: 100 at most. */
  search(
    query: string,
    options?: { workspace?: string; sort?: 'best' | 'newest'; limit?: number; after?: string },
  ): Promise<Found>
  /** Who is in the workspace, without accounts that were closed. `query`: a part of the name, title or email. */
  users(options?: { workspace?: string; query?: string; limit?: number; after?: string }): Promise<Users>
  /** Someone in the workspace, by their id. */
  user(id: string, options?: { workspace?: string }): Promise<User>
  /** Saves a file of a message into a file of the session. */
  download(file: SlackFile, path: string): Promise<void>
  /** Opens a channel in Slack, which marks it as read. The page it answers with is `page` from then on. */
  open(channel: string, options?: { workspace?: string }): Promise<Page>
  /**
   * Sends: a message to a channel, or to someone directly by their user id. `threadTs`: the `ts` of the message that it answers in a
   * thread. `broadcast`: such an answer is shown in the channel too.
   */
  send(
    channel: string,
    text: Mrkdwn,
    options?: { workspace?: string; threadTs?: string; broadcast?: boolean },
  ): Promise<SentMessage>
  /** Sends: puts another text in place of that of a message, which only works for the user’s own. */
  edit(channel: string, ts: string, text: Mrkdwn, options?: { workspace?: string }): Promise<void>
  /** Sends: deletes a message of the user, for good. */
  delete(channel: string, ts: string, options?: { workspace?: string }): Promise<void>
  /** Sends: a reaction to a message. `name`: that of the emoji, such as `thumbsup`. */
  react(channel: string, ts: string, name: string, options?: { workspace?: string }): Promise<void>
  /** Sends: takes the reaction back. */
  unreact(channel: string, ts: string, name: string, options?: { workspace?: string }): Promise<void>
}

/**
 * `*bold*`, `_italic_`, `~struck~`, and code in backticks. Mentions take ids: `<@U…>` for someone, `<#C…>` for a channel, `<!here>` for
 * all who are there. `@ana` stays plain text. A link is `<https://example.com|its text>`. Any other `&`, `<` and `>` is written as
 * `&amp;`, `&lt;` and `&gt;`.
 */
export type Mrkdwn = string

export interface Workspace {
  id: string
  name: string
  domain: string
  url: string
  /** Who the user is there. */
  userId: string
  /** The one that the user was in last. */
  current: boolean
}

export interface Channel {
  id: string
  /** Of a direct message, the name of the other person. */
  name: string
  type: 'public' | 'private' | 'group' | 'direct'
  /** Who a direct message is with. */
  userId: string | null
  topic: string | null
  purpose: string | null
}

/** In all lists, `next` is what `after` takes to go on, with the same options. Null: there are no more. */
export interface Channels {
  channels: Channel[]
  next: string | null
}

export interface Unread {
  channels: (Pick<Channel, 'id' | 'name' | 'type'> & {
    /** How often the user is mentioned. */
    mentions: number
    /** When the latest message came. */
    latest: string | null
    /** The `ts` up to which it was read. */
    lastRead: string | null
  })[]
  threads: { unread: boolean; mentions: number }
}

export interface Message {
  /** The id of the message in its channel. */
  ts: string
  date: string
  url: string
  author: { id: string | null; name: string }
  text: string
  /** The `ts` of the message that the thread is about. */
  threadTs: string | null
  replies: number
  reactions: { name: string; count: number }[]
  files: SlackFile[]
}

export interface SentMessage {
  /** The id of the channel, also of a direct message. */
  channel: string
  ts: string
  url: string
}

export interface Messages {
  messages: Message[]
  next: string | null
}

export interface Found {
  messages: (Pick<Message, 'ts' | 'date' | 'url' | 'author' | 'text' | 'threadTs' | 'files'> & {
    channel: Pick<Channel, 'id' | 'name' | 'type'>
  })[]
  total: number
  /** It counts in steps of `limit`, which has to stay the same. */
  next: string | null
}

export interface SlackFile {
  id: string
  name: string
  type: string
  size: number
  url: string
}

export interface User {
  id: string
  name: string
  /** What is unique, and what `from:@…` takes in a search. */
  handle: string
  title: string | null
  email: string | null
  timeZone: string | null
  status: string | null
  bot: boolean
  /** False: the account was closed. */
  active: boolean
}

export interface Users {
  users: User[]
  next: string | null
}
