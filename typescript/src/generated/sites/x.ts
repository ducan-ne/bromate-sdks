// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Page } from '../../sites.ts'

/** Someone is given by their name, with or without `@`, or by the address of their page. A post is given by its id or address. */
export interface X {
  /** Who the browser is signed in as. */
  me(): Promise<User>
  /** Someone on X, by their name. */
  user(username: string): Promise<User>
  /** The home page: what X chose for the user, or with `following` the latest of who they follow. */
  timeline(options?: Paging & { following?: boolean }): Promise<Posts>
  /** What someone wrote and reposted, the latest first, without what they pinned. */
  posts(username: string, options?: Paging): Promise<Posts>
  /**
   * Searches posts, with what X's search box takes: `from:ana since:2026-01-31 min_faves:100 lang:en -filter:replies`. `latest`: the newest
   * first, and not the top ones.
   */
  search(query: string, options?: Paging & { latest?: boolean }): Promise<Posts>
  /** A post with what is around it. */
  read(post: string, options?: { after?: string }): Promise<Thread>
  /** An article, which is longer than a post, by the post that has it. */
  article(post: string): Promise<Article>
  /** What the user bookmarked, the latest first. `folder`: only what is in that one, by its `id` in `bookmarkFolders()`. */
  bookmarks(options?: Paging & { folder?: string }): Promise<Posts>
  /** The folders that the user made for bookmarks. Only accounts with Premium have them. */
  bookmarkFolders(): Promise<BookmarkFolder[]>
  /** What the user liked, the latest first. X shows nobody what others liked. */
  likes(options?: Paging): Promise<Posts>
  /** Who follows someone, the latest first. */
  followers(username: string, options?: Paging): Promise<Users>
  /** Whom someone follows, the latest first. */
  following(username: string, options?: Paging): Promise<Users>
  /** The lists that the user made or follows. */
  lists(): Promise<List[]>
  /** What the people on a list posted, the latest first. A list is given by its id or address. */
  listPosts(list: string, options?: Paging): Promise<Posts>
  /** Who is on a list. */
  listMembers(list: string, options?: Paging): Promise<Users>
  /** What X tells the user about, the latest first. */
  notifications(options?: Paging): Promise<Notifications>
  /**
   * Changes: opens X's composer, which is `page` from then on. Nothing is posted before you click: page.click('[data-testid="tweetButton"]').
   * `replyTo`: the post that it answers.
   */
  compose(draft: { text?: string; replyTo?: string }): Promise<Page>
  /**
   * Sends: posts a post. `replyTo`: the post that it answers. `quote`: the post that is shown in it. `files`: up to 4 pictures of the
   * session, or one GIF or video. X may refuse it as automated: use `compose` then, and let the user click.
   */
  post(draft: { text?: string; files?: string[]; replyTo?: string; quote?: string }): Promise<Posted>
  /** Sends: deletes a post of the user, for good. */
  delete(post: string): Promise<void>
  /** Sends: likes a post. Its author hears of it. */
  like(post: string): Promise<void>
  /** Sends: takes the like back. */
  unlike(post: string): Promise<void>
  /** Sends: shows the post to who follows the user. */
  repost(post: string): Promise<void>
  /** Sends: takes the repost back. */
  unrepost(post: string): Promise<void>
  /** Changes: bookmarks a post, which only the user sees. */
  bookmark(post: string): Promise<void>
  /** Changes: takes the bookmark away. */
  unbookmark(post: string): Promise<void>
  /** Sends: follows someone, who hears of it. Someone whose posts are protected is asked first. */
  follow(username: string): Promise<void>
  /** Sends: follows someone no longer. Nobody is told, but they can see it. */
  unfollow(username: string): Promise<void>
}

export interface Paging {
  /** About how many, 100 at most, and 20 unless given. X rounds it as it likes, and nothing is left out for it. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export interface User {
  id: string
  username: string
  name: string
  url: string
  bio: string
  location: string | null
  website: string | null
  picture: string | null
  followers: number
  following: number
  posts: number
  verified: boolean
  joined: string | null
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
  /** Null: X doesn't say. */
  author: Author | null
  date: string | null
  likes: number
  reposts: number
  replies: number
  bookmarks: number
  views: number | null
  /** The id of the post that this one answers. */
  replyTo: string | null
  /** Who brought this post into the list, if not its author. */
  repostedBy: string | null
  media: Media[]
  quoted: Post | null
}

export interface Media {
  type: 'photo' | 'video' | 'gif'
  url: string
  /** A picture of a video. */
  preview: string | null
}

export interface Posts {
  posts: Post[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

/** With `after`, there are only more `replies`. */
export interface Thread {
  post: Post | null
  /** What the post answers, from the first on. */
  above: Post[]
  /** How its author went on below it. */
  thread: Post[]
  /** What others answered, and the answers to these. */
  replies: Post[]
  next: string | null
}

export interface Notifications {
  notifications: {
    id: string
    /** In X's own words, such as `heart_icon`, `person_icon` or `user_replied_to_your_tweet`. */
    kind: string
    date: string | null
    text: string
    people: Author[]
    post: { id: string; url: string; text: string } | null
  }[]
  next: string | null
}

export interface Users {
  users: User[]
  next: string | null
}

export interface List {
  id: string
  name: string
  url: string
  description: string
  /** Null: X doesn't say. */
  owner: Author | null
  members: number
  followers: number
  private: boolean
}

export interface BookmarkFolder {
  id: string
  name: string
}

export interface Article {
  title: string
  author: Author | null
  url: string
  picture: string | null
  /** In Markdown. */
  text: string
}
