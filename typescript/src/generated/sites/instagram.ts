// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Someone is given by their name, with or without `@`, or by the address of their profile. A post is given by its address or its `id`,
 * and reels are posts too. A comment is given by its address.
 */
export interface Instagram {
  /** Who the browser is signed in as. */
  me(): Promise<User>
  /** The home page without ads: what Instagram chose for the user, or with `following` only what those posted whom they follow. */
  feed(options?: Paging & { following?: boolean }): Promise<Posts>
  /** Someone on Instagram, by their name. */
  profile(username: string): Promise<User>
  /** What someone posted, the latest first, after what they pinned. */
  posts(username: string, options?: Paging): Promise<Posts>
  /** A post with all of its pictures and videos. */
  read(post: string): Promise<Post>
  /**
   * The comments on a post, or the replies to a comment. Those on a post begin with what Instagram thinks matters most, or with `newest`
   * with the latest.
   */
  comments(on: string, options?: Paging & { newest?: boolean }): Promise<Comments>
  /** Searches posts by words, or by a hashtag such as `#flowers`. Instagram chooses the order. */
  search(query: string, options?: Paging): Promise<Posts>
  /** Searches people by their name. Instagram gives a few, and no more after these. */
  searchUsers(query: string): Promise<Person[]>
  /** What Instagram suggests on its page “Explore”. */
  explore(options?: Paging): Promise<Posts>
  /** What the user saved, the latest first. */
  saved(options?: Paging): Promise<Posts>
  /** What is in someone's story now. They don't hear that it was read. */
  stories(username: string): Promise<Story[]>
  /** Who follows someone. */
  followers(username: string, options?: Paging): Promise<People>
  /** Whom someone follows. */
  following(username: string, options?: Paging): Promise<People>
  /** What Instagram told the user about lately, the latest first. */
  notifications(): Promise<Notification[]>
  /** The latest conversations in the user's inbox, each with its last message. */
  messages(): Promise<Conversation[]>
  /** The messages of a conversation, by its `id` in `messages()`, the newest first. They stay unread. */
  conversation(id: string, options?: { after?: string }): Promise<Messages>
  /**
   * Puts the pictures and videos of a post into the folder of the session, and says where they are. The first one is at `path`. Others go
   * next to it with their number: `trip.jpg`, `trip-2.jpg`, `trip-3.mp4`.
   */
  download(post: string, path: string): Promise<Download[]>
  /**
   * Sends: posts files of the session: a picture, a video, which becomes a reel, or up to 10 of both to swipe through. Pictures can be of
   * any kind that the browser shows, and go out as JPEG without where they were taken. They are to be between 3:4 and 1.91:1, and the
   * others in a post are cut to the form of the first. Videos are MP4 or MOV, and take Instagram some minutes.
   */
  post(draft: { files: string[]; caption?: string }): Promise<Posted>
  /** Sends: puts a picture or a video into the user's story for a day. A picture that isn't 9:16 gets a black border. */
  story(file: string): Promise<Posted>
  /** Sends: deletes a post of the user, for good. */
  delete(post: string): Promise<void>
  /** Sends: comments on a post, or replies to a comment. */
  comment(on: string, text: string): Promise<Posted>
  /** Sends: deletes a comment of the user, or one on their post. */
  deleteComment(comment: string): Promise<void>
  /** Sends: likes a post. Its author hears of it. */
  like(post: string): Promise<void>
  /** Sends: takes the like back. */
  unlike(post: string): Promise<void>
  /** Changes: saves a post, which only the user sees. */
  save(post: string): Promise<void>
  /** Changes: takes a post out of what is saved. */
  unsave(post: string): Promise<void>
  /** Sends: follows someone, who hears of it. Someone whose profile is private is asked first. */
  follow(username: string): Promise<void>
  /** Sends: follows someone no longer, or takes the request back. Nobody is told, but they can see it. */
  unfollow(username: string): Promise<void>
  /** Sends: a message, to someone or into a conversation by its `id` in `messages()`. */
  message(to: string, text: string): Promise<SentMessage>
}

export interface Paging {
  /** About how many, 50 at most, and 12 unless given. Instagram gives some at a time, and none is left out: so there can be more. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export interface Person {
  id: string
  username: string
  name: string
  url: string
  picture: string | null
  verified: boolean
}

export interface User extends Person {
  bio: string
  /** The addresses in their profile. */
  links: string[]
  /** What they say they are, such as `Artist`. */
  category: string | null
  followers: number | null
  following: number | null
  posts: number | null
  /** Only who follows them sees what they post. */
  private: boolean
  /** Whether the user follows them. */
  followed: boolean
  /** Whether they follow the user. */
  followsYou: boolean
}

export interface People {
  people: Person[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface Author {
  username: string
  name: string
  url: string
}

export interface Posted {
  id: string
  url: string
}

export interface Post {
  id: string
  url: string
  /** Its caption. */
  text: string
  author: Author
  /** The names of others who posted it together with its author. */
  with: string[]
  date: string | null
  /** Null: its author hides it. */
  likes: number | null
  comments: number | null
  /** How often a video was played, where Instagram says it. */
  views: number | null
  /** Whether the user liked it. */
  liked: boolean
  location: string | null
  /** In their order. */
  media: Media[]
}

export interface Media {
  type: 'photo' | 'video'
  /** Of the file, which works for some hours. Null for a video in a list that doesn't have it: `read()` does. */
  url: string | null
  /** A picture of a video. */
  preview: string | null
  /** What is on it, in words. */
  description: string | null
}

export interface Posts {
  posts: Post[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface Story extends Media {
  id: string
  /** The address of its page, where `url` is that of the file. */
  page: string
  date: string | null
  /** From then on, only the user can still see their own. */
  until: string | null
}

export interface Comment {
  id: string
  /** What `comment()`, `comments()` and `deleteComment()` take. */
  url: string
  text: string
  author: Author
  date: string | null
  likes: number
  replies: number
  /** Whether the user liked it. */
  liked: boolean
}

export interface Comments {
  comments: Comment[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface Notification {
  id: string
  /** In Instagram's own words, such as `user_followed` or `comment_like`. */
  kind: string
  date: string | null
  text: string
  /** The post that it is about. */
  post: Posted | null
}

export interface Conversation {
  id: string
  /** As Instagram shows it: who else is in it, or the name of a group. */
  name: string
  people: Author[]
  last: {
    date: string | null
    /** The message, or what Instagram says of one without a text. */
    text: string
    /** Whether the user wrote it. */
    isOwn: boolean
  } | null
}

export interface Message {
  id: string
  /**
   * In Instagram's own words: `Text`, `Image`, `AnimatedMedia`, `XMA` for what is shared, `AdminText` for what Instagram says, or
   * `RavenVideo` for what can only be seen once, in the app.
   */
  kind: string
  date: string | null
  /** Null: Instagram doesn't say. */
  from: Author | null
  text: string
  /** What is shared in it: a post, a story or a page. */
  link: string | null
  /** The addresses of those that are in it. */
  pictures: string[]
}

export interface Messages {
  messages: Message[]
  next: string | null
}

export interface SentMessage {
  id: string
}

export interface Download {
  path: string
  type: 'photo' | 'video'
}
