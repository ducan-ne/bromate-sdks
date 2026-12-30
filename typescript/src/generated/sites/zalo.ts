// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * The chats of the user's own Zalo account, as far as this browser has them. `chat` is always its `id`, that of a person or of a group.
 * The first call takes up to half a minute, as Zalo opens in the background.
 */
export interface Zalo {
  /** Who is signed in. */
  me(): Promise<Person>
  /** The chats, the latest first. `query`: a part of the name. `unread`: only those with something that the user hasn't read. */
  chats(options?: { query?: string; unread?: boolean; limit?: number; after?: string }): Promise<Chats>
  /** The messages of a chat, the latest first. The other side isn't told that they were seen. `query`: only those with this in their text. */
  messages(chat: string, options?: { query?: string; limit?: number; after?: string }): Promise<Messages>
  /** The user's friends on Zalo, by name. `query`: a part of the name. */
  friends(options?: { query?: string; limit?: number; after?: string }): Promise<Friends>
  /** Who is in a group. */
  members(group: string): Promise<Member[]>
  /** Saves a file, photo, video or voice message into a file of the session. Zalo keeps them for some time only. */
  download(file: ZaloFile, path: string): Promise<void>
  /**
   * Sends: a message to a person or a group. `replyTo`: the `id` of a message of the same chat that it answers. Zalo limits accounts that
   * write to many people at once.
   */
  send(chat: string, text: string, options?: { replyTo?: string }): Promise<SentMessage>
  /** Sends: a file of the session, a photo as well, without a text. */
  sendFile(chat: string, path: string): Promise<SentMessage>
  /** Sends: takes back a message of the user for everyone, which Zalo allows for a day. */
  unsend(message: string): Promise<void>
}

export interface Person {
  id: string
  name: string
}

export interface Chat {
  id: string
  /** Null: this browser doesn't know it. */
  name: string | null
  group: boolean
  /** The user's own cloud, which only they see. */
  cloud: boolean
  /** Zalo encrypts it from end to end. It can be read here, and not written to. */
  encrypted: boolean
  unread: number
  last: { date: string; mine: boolean; type: MessageType; text: string } | null
}

/** In all lists, `next` is what `after` takes to go on, with the same options. Null: there are no more. */
export interface Chats {
  chats: Chat[]
  next: string | null
}

export type MessageType =
  | 'text'
  | 'photo'
  | 'video'
  | 'voice'
  | 'file'
  | 'sticker'
  | 'gif'
  | 'link'
  | 'contact'
  | 'call'
  | 'location'
  | 'poll'
  /** Taken back by who sent it. */
  | 'unsent'
  /** What Zalo says of the chat, such as that someone joined. */
  | 'event'
  | 'other'

export interface Message {
  id: string
  date: string
  from: { id: string; name: string | null }
  mine: boolean
  type: MessageType
  text: string
  /** What it answers. */
  answers: { id: string; text: string } | null
  link: string | null
  files: ZaloFile[]
}

export interface ZaloFile {
  name: string
  type: 'photo' | 'video' | 'voice' | 'file' | 'gif'
  url: string
}

export interface Messages {
  messages: Message[]
  next: string | null
}

export interface Friends {
  friends: Person[]
  next: string | null
}

export interface Member {
  id: string
  /** Null: this browser doesn't know it. */
  name: string | null
  admin: boolean
}

export interface SentMessage {
  id: string
  chat: string
}
