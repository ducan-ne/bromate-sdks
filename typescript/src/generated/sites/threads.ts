// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Someone is given by their name, with or without `@`, or by the address of their profile. A post is given by its address or its `id`.
 * A reply is a post too, so all that takes a post takes a reply.
 */
export interface Threads {
  /** Who the browser is signed in as. */
  me(): Promise<User>
  /** The home page: what Threads chose for the user, or with `following` what those wrote whom they follow. */
  feed(options?: Paging & { following?: boolean }): Promise<Posts>
  /** Someone on Threads, by their name. */
  profile(username: string): Promise<User>
  /** What someone posted, the latest first, after what they pinned. `replies`: what they replied to others instead. */
  posts(username: string, options?: Paging & { replies?: boolean }): Promise<Posts>
  /** A post with what it answers and its first replies. `next` is for `replies()`. */
  read(post: string): Promise<Thread>
  /** The replies to a post, those first that Threads thinks matter most, each with the answers that Threads shows below it. */
  replies(post: string, options?: Paging): Promise<Posts>
  /** Searches posts. `sort`: `top` unless given, or `recent` for the latest ones. */
  search(query: string, options?: Paging & { sort?: 'top' | 'recent' }): Promise<Posts>
  /** Searches people by their name, or by what they say of themselves. Threads gives 40 at most, and no more after these. */
  searchUsers(query: string, options?: { limit?: number }): Promise<FoundUser[]>
  /** What Threads tells the user about, the latest first. It stays unread for them. */
  notifications(options?: Paging): Promise<Notifications>
  /** What the user saved, the latest first. */
  saved(options?: Paging): Promise<Posts>
  /**
   * Sends: posts a text of 500 characters at most. `files`: up to 20 pictures of the session, JPEG or PNG, which may come without a text.
   * `replyTo`: the post that it answers. `quote`: the post that is shown in it.
   */
  post(text: string, options?: { files?: string[]; replyTo?: string; quote?: string }): Promise<Posted>
  /** Sends: deletes a post or a reply of the user, for good. */
  delete(post: string): Promise<void>
  /** Sends: likes a post. Its author hears of it. */
  like(post: string): Promise<void>
  /** Sends: takes the like back. */
  unlike(post: string): Promise<void>
  /** Sends: shows the post to who follows the user. */
  repost(post: string): Promise<void>
  /** Sends: takes the repost back. */
  unrepost(post: string): Promise<void>
  /** Changes: saves a post, which only the user sees. */
  save(post: string): Promise<void>
  /** Changes: takes a post out of what is saved. */
  unsave(post: string): Promise<void>
  /** Sends: follows someone, who hears of it. Someone whose profile is private is asked first. */
  follow(username: string): Promise<void>
  /** Sends: follows someone no longer, or takes the request back. Nobody is told, but they can see it. */
  unfollow(username: string): Promise<void>
}

export interface Paging {
  /**
   * About how many, 50 at most, and 20 unless given. Threads gives a few at a time, and none is left out: so there can be some more than
   * `limit`.
   */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export interface FoundUser {
  id: string
  username: string
  name: string
  url: string
  bio: string
  picture: string | null
  followers: number | null
  verified: boolean
  /** Only who follows them sees what they post. */
  private: boolean
  /** Whether the user follows them. */
  following: boolean
  /** Whether they follow the user. */
  followsYou: boolean
}

export interface User extends FoundUser {
  /** The addresses in their profile. */
  links: string[]
}

export interface Posted {
  id: string
  url: string
}

export interface Author {
  username: string
  name: string
  url: string
}

export interface Post {
  id: string
  url: string
  text: string
  author: Author
  date: string | null
  /** Null: its author hides it. */
  likes: number | null
  replies: number
  reposts: number
  quotes: number
  /** Whether the user liked it. */
  liked: boolean
  /** Whether the user reposted it. */
  reposted: boolean
  /** The post that this one answers, and who wrote it. */
  replyTo: { id: string; username: string | null } | null
  /** Who brought this post into the list, if not its author. */
  repostedBy: string | null
  topic: string | null
  media: Media[]
  /** The page that is shown below the text. */
  link: { url: string; title: string } | null
  quoted: Post | null
}

export interface Media {
  type: 'photo' | 'video'
  url: string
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

export interface Thread {
  post: Post
  /** What the post answers, from the first on. */
  above: Post[]
  replies: Post[]
  /** What `after` of `replies()` takes for those after these. */
  next: string | null
}

export interface Notifications {
  notifications: {
    id: string
    /** In Threads' own words, such as `like` or `people_you_may_follow`. */
    kind: string
    date: string | null
    text: string
    /** What was written, or how the post begins that it is about. */
    says: string
    people: string[]
    post: Posted | null
  }[]
  next: string | null
}
