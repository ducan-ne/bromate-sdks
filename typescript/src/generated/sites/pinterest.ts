// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * A pin is given by its id or its address. A board by its id, its address, or as `username/its-name` from that address. Someone by their
 * username or the address of their page. Ids are texts: they are too long for a number.
 */
export interface Pinterest {
  /** Who the browser is signed in as. */
  me(): Promise<Me>
  /** What Pinterest chose for the user's home page, without the ads. */
  feed(options?: Paging): Promise<Pins>
  /** Searches the pins of everyone. */
  searchPins(query: string, options?: Paging): Promise<Pins>
  /** Searches the boards of everyone. */
  searchBoards(query: string, options?: Paging): Promise<Boards>
  /** Searches people by their name. */
  searchUsers(query: string, options?: Paging): Promise<People>
  /** Someone on Pinterest, by their name. */
  user(username: string): Promise<User>
  /** Someone's boards, the last used first. The user's own unless given, with their secret ones. */
  boards(username?: string, options?: Paging): Promise<Boards>
  /** The pins that someone made or saved, which others can see. */
  pins(username: string, options?: Paging): Promise<Pins>
  /** What is on a board. `section`: only there, by its name or id. */
  boardPins(board: string, options?: Paging & { section?: string }): Promise<Pins>
  /** The parts that a board is divided into. */
  boardSections(board: string, options?: Paging): Promise<Sections>
  /** A pin, with what the lists don't have: its link, and how often it was saved. */
  read(pin: string): Promise<FullPin>
  /** What people said about a pin. It is the same for all who saved it. */
  comments(pin: string, options?: Paging): Promise<Comments>
  /** Pins that Pinterest finds similar. */
  related(pin: string, options?: Paging): Promise<Pins>
  /** What Pinterest tells the user about. */
  notifications(): Promise<Notification[]>
  /** Puts the picture of a pin into a file, as large as Pinterest has it, or its video. Some videos can't be had as one file. */
  download(pin: string, path: string): Promise<void>
  /**
   * Sends: makes a pin of a picture: a `file` of the session, 20 MB at most, or the address of one, `imageUrl`. `link`: where the pin leads.
   * `alt`: what is in the picture, for who can't see it. `section`: by its name or id.
   * Only sends when others see the board: it isn't secret, or is shared.
   */
  post(pin: {
    board: string
    file?: string
    imageUrl?: string
    section?: string
    title?: string
    text?: string
    link?: string
    alt?: string
  }): Promise<Made>
  /**
   * Sends: changes a pin of the user, or puts it on another `board` or `section`. An empty text takes away what is there. Pinterest keeps the
   * link of a pin that was saved from someone, so look at the `link` of the answer.
   * Only sends when others see its board, or the one that it goes to.
   */
  edit(
    pin: string,
    changes: {
      title?: string
      text?: string
      link?: string
      alt?: string
      board?: string
      section?: string
    },
  ): Promise<FullPin>
  /** Sends: deletes a pin of the user for good, also one that `save()` made. Only sends when others see its board. */
  delete(pin: string): Promise<void>
  /**
   * Sends: saves a pin to a board of the user. The answer is their own copy of it, which `delete()` takes away again.
   * Only sends when others see the board.
   */
  save(pin: string, board: string, options?: { section?: string }): Promise<Made>
  /** Sends: makes a board. Everyone can see it, unless it is `secret`. Only sends when it isn't. */
  createBoard(name: string, options?: { secret?: boolean; about?: string }): Promise<Made>
  /** Sends: changes a board. With another name, it has another address. Only sends when others see it, before or after. */
  editBoard(board: string, changes: { name?: string; about?: string; secret?: boolean }): Promise<Made>
  /** Sends: deletes a board, with all its pins. Only sends when others see it. */
  deleteBoard(board: string): Promise<void>
  /** Sends: divides a board further. Only sends when others see the board. */
  createSection(board: string, name: string): Promise<Made>
  /** Sends: deletes a section, by its name or id. Its pins stay on the board. Only sends when others see the board. */
  deleteSection(board: string, section: string): Promise<void>
  /** Sends: a comment on a pin. Everyone sees it, also when the pin is on a secret board, as others may have the same pin. */
  comment(pin: string, text: string): Promise<{ id: string }>
  /** Sends: deletes a comment of the user, by its `id` in `comments(pin)`. */
  deleteComment(pin: string, comment: string): Promise<void>
  /** Sends: follows someone, who hears of it. */
  follow(username: string): Promise<void>
  /** Sends: follows someone no longer. Nobody is told, but they can see it. */
  unfollow(username: string): Promise<void>
}

export interface Paging {
  /** About how many, 100 at most, and 25 unless given. There can be more, as nothing that Pinterest gave is left out. */
  limit?: number
  /** Where to go on: `next` of the answer before, to the same call. Null there: there are no more. */
  after?: string
}

/** What was made. */
export interface Made {
  id: string
  url: string
}

export interface Me {
  username: string
  name: string
  url: string
  picture: string | null
}

export interface Person {
  username: string
  name: string
  url: string
}

export interface User extends Person {
  about: string
  website: string | null
  picture: string | null
  followers: number | null
  following: number | null
  pins: number | null
  boards: number | null
  /** By the user. */
  followed: boolean
}

export interface People {
  people: (Person & { followers: number | null; pins: number | null; boards: number | null })[]
  next: string | null
}

export interface Pin {
  id: string
  url: string
  title: string
  text: string
  /** Whose pin it is. They may have saved it from someone else. */
  by: Person | null
  board: { id: string; name: string; url: string } | null
  /** The address of the picture. That of a video is one of its frames. */
  image: string | null
  isVideo: boolean
  createdAt: string | null
}

export interface Pins {
  pins: Pin[]
  next: string | null
}

export interface FullPin extends Pin {
  /** Where the pin leads. */
  link: string | null
  alt: string | null
  /** Of the video. One that ends in `.m3u8` comes in pieces. */
  video: string | null
  section: { id: string; name: string } | null
  /** By everyone who has this pin. */
  saves: number | null
  comments: number | null
}

export interface Board {
  id: string
  name: string
  url: string
  about: string
  owner: Person | null
  pins: number | null
  sections: number | null
  /** Only its owner sees it, and who they share it with. */
  secret: boolean
  /** Others put pins there too. */
  shared: boolean
}

export interface Boards {
  boards: Board[]
  next: string | null
}

export interface Sections {
  sections: { id: string; name: string; pins: number | null }[]
  next: string | null
}

export interface Comments {
  comments: {
    id: string
    text: string
    by: Person | null
    createdAt: string | null
    replies: number | null
    /** Of those who show how they made it themselves. */
    pictures: string[]
  }[]
  next: string | null
}

export interface Notification {
  id: string
  /** In the language of the user. */
  text: string
  date: string | null
  unread: boolean
  about: { type: 'pin' | 'board' | 'user'; name: string; url: string }[]
}
