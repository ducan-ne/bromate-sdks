// Made from the public API of Bromate. What is changed here is lost the next time.

/** A subreddit is given by its name or its address. */
export interface Reddit {
  /**
   * Posts that Reddit's own search finds. `subreddit`: only there, by its name. `limit`: 100 at most. Reddit gives a few posts at a
   * time, and none is left out: so there can be some more than `limit`. `read` has the rest of a post, by its `id`.
   */
  search(
    query: string,
    options?: {
      subreddit?: string
      sort?: 'relevance' | 'hot' | 'top' | 'new' | 'comments'
      time?: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all'
      limit?: number
      after?: string
    },
  ): Promise<Found>
  /** The subreddits that the user has joined. `limit`: 100 at most. */
  subscribed(options?: { limit?: number; after?: string }): Promise<Subreddits>
  /** Changes: joins a subreddit. Nobody else is told. */
  join(subreddit: string): Promise<void>
  /** Changes: leaves a subreddit. */
  leave(subreddit: string): Promise<void>
  /** Changes: keeps a post or a comment for the user, who sees it in `saved()`. */
  save(thing: Thing): Promise<void>
  /** Changes: takes a post or a comment out of what is saved. */
  unsave(thing: Thing): Promise<void>
  /** Sends: a post in a subreddit, with a `text` in Markdown, or a `url`. */
  post(
    subreddit: string,
    post: { title: string; text?: string; url?: string; nsfw?: boolean },
  ): Promise<Posted>
  /** Sends: a comment, in Markdown, on a post or as an answer to a comment. */
  comment(on: Thing, text: string): Promise<Posted>
  /** Sends: the user's vote. `none` takes it back. */
  vote(on: Thing, vote: 'up' | 'down' | 'none'): Promise<void>
  /** Sends: takes a post or a comment of the user away for everyone. Reddit doesn't say so when it isn't theirs. */
  delete(thing: Thing): Promise<void>
}

/** The address of a post or of a comment. Or the id of a post, such as `1abc`. */
export type Thing = string

export interface Posted {
  url: string
}

/** In both lists, `next` is what `after` takes to go on. Null: there are no more. */
export interface Found {
  posts: {
    id: string
    title: string
    url: string
    subreddit: string
    author: string | null
    createdAt: string | null
    votes: number | null
    comments: number | null
    /** What was found in the post or in a comment. */
    passage: string | null
    nsfw: boolean
  }[]
  next: string | null
}

export interface Subreddits {
  subreddits: {
    name: string
    title: string
    about: string | null
    url: string
    members: number | null
    nsfw: boolean
  }[]
  next: string | null
}

export interface More {
  /** Reddit personalized home feed (Best, requires login) */
  home(options?: {
    /** Number of posts (1–100). Unless given: 25 */
    limit?: number
  }): Promise<
    Array<{
      rank: unknown
      title: unknown
      subreddit: unknown
      score: unknown
      comments: unknown
      postId: unknown
      author: unknown
      url: unknown
      post_hint: unknown
      url_overridden_by_dest: unknown
      preview_image_url: unknown
      gallery_urls: unknown
    }>
  >

  /** Read a Reddit post and its comments */
  read(
    /** Post ID (e.g. 1abc123) or full URL */
    postId: string,
    options?: {
      /** Comment sort: best, top, new, controversial, old, qa */
      sort?: string
      /** Number of top-level comments. Unless given: 25 */
      limit?: number
      /** Max reply depth (1=no replies, 2=one level of replies, etc.) */
      depth?: number
      /** Max replies shown per comment at each level (sorted by score). Unless given: 5 */
      replies?: number
      /** Max characters per comment body (min 100). Unless given: 2000 */
      maxLength?: number
      /** Follow Reddit "more comments" stubs by calling /api/morechildren.json */
      expandMore?: boolean
      /** Max expansion passes when `expandMore` is on (1–5; each round can fan out new "more" stubs). Unless given: 2 */
      expandRounds?: number
      /** With `expandMore`: if Reddit denies /api/morechildren (HTTP 401/403, network-security block, or rate limit), keep the comments already loaded and append a NOTICE row instead of failing */
      allowPartial?: boolean
    },
  ): Promise<
    Array<{
      type: unknown
      author: unknown
      score: unknown
      text: unknown
      post_hint: unknown
      url_overridden_by_dest: unknown
      preview_image_url: unknown
      gallery_urls: unknown
    }>
  >

  /** Browse your saved Reddit posts */
  saved(options?: {
    /** Unless given: 15 */
    limit?: number
  }): Promise<Array<{ title: unknown; subreddit: unknown; score: unknown; comments: unknown; url: unknown }>>

  /** Show metadata for a Reddit subreddit (subscribers, description, created date, NSFW) */
  subredditInfo(
    /** Subreddit name (no `r/` prefix needed) */
    name: string,
  ): Promise<Record<string, unknown>>

  /** Get posts from a specific Subreddit */
  subreddit(
    /** Subreddit name (no `r/` prefix; e.g. `python`) */
    name: string,
    options?: {
      /** Sorting method: hot, new, top, rising, controversial */
      sort?: string
      /** Time filter for top/controversial: hour, day, week, month, year, all */
      time?: string
      /** Unless given: 15 */
      limit?: number
    },
  ): Promise<
    Array<{
      id: unknown
      title: unknown
      subreddit: unknown
      author: unknown
      upvotes: unknown
      comments: unknown
      url: unknown
      created_utc: unknown
      selftext: unknown
      post_hint: unknown
      url_overridden_by_dest: unknown
      preview_image_url: unknown
      gallery_urls: unknown
    }>
  >

  /** View a Reddit user's comment history */
  userComments(
    /** Reddit username (no `u/` prefix needed) */
    username: string,
    options?: {
      /** Unless given: 15 */
      limit?: number
    },
  ): Promise<Array<{ subreddit: unknown; score: unknown; body: unknown; url: unknown }>>

  /** View a Reddit user's submitted posts */
  userPosts(
    /** Reddit username (no `u/` prefix needed) */
    username: string,
    options?: {
      /** Unless given: 15 */
      limit?: number
    },
  ): Promise<Array<{ title: unknown; subreddit: unknown; score: unknown; comments: unknown; url: unknown }>>

  /** View a Reddit user profile */
  user(
    /** Reddit username (no `u/` prefix needed) */
    username: string,
  ): Promise<{
    username: unknown
    postKarma: unknown
    commentKarma: unknown
    totalKarma: unknown
    accountCreated: unknown
  }>

  /** Show the currently logged-in Reddit user */
  whoami(): Promise<{
    username: unknown
    postKarma: unknown
    commentKarma: unknown
    totalKarma: unknown
    accountCreated: unknown
    gold: unknown
    mod: unknown
    verifiedEmail: unknown
    hasMail: unknown
    inboxCount: unknown
  }>
}
