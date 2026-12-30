// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Meta Business Suite is where someone looks after the Facebook pages they manage. A page is given by its `id`, and a post by its `id` in
 * `posts()` of that page. What anyone can see of a page is in `facebook`. Times are in ISO 8601.
 */
export interface FacebookBusiness {
  /** The pages that the user manages. */
  pages(): Promise<Page[]>
  /** What a page has posted, or is about to, the latest first. */
  posts(page: string, options?: PostsOptions): Promise<{ posts: Post[]; next: string | null }>
  /** How a page does, next to as many days before. */
  stats(page: string, options?: StatsOptions): Promise<Stats>
  /** Who follows a page: in how many of 100 cases they are from a country or a city. Facebook tells it once there are enough. */
  audience(page: string): Promise<{ followers: number | null; countries: Share[]; cities: Share[] }>
  /** How a post does that is published. */
  postStats(page: string, post: string): Promise<PostStats>
  /** Whether a page earns money with its videos, and what it did in the last 28 days. */
  earnings(page: string): Promise<Earnings>
  /** The playlists of a page, which `post` can put a video in. */
  playlists(page: string): Promise<Playlist[]>
  /**
   * The comments on a post that is published, those that Facebook takes for the most relevant first, or the `newest`. `answersTo`: the `id`
   * of a comment, for the answers to it.
   */
  comments(page: string, post: string, options?: CommentsOptions): Promise<Comments>
  /** Sends: comments on a post as the page. `replyTo`: the `id` of the comment that it answers. */
  comment(page: string, post: string, text: string, options?: { replyTo?: string }): Promise<PostedComment>
  /** Sends: deletes a comment on a post of the page for good, its own or that of someone else. By its `id`. */
  deleteComment(page: string, comment: string): Promise<void>
  /**
   * Changes: uploads a video that nobody sees, and tells whether Facebook finds something in it that belongs to others. What it doesn’t find
   * may still be claimed later.
   */
  checkCopyright(page: string, video: string): Promise<Copyright>
  /**
   * Sends: posts as a page, a text, `photos` or a `video`. With a `schedule`, it does so then. A `draft` only changes something, which
   * nobody sees but who manages the page. A video becomes a reel.
   */
  post(page: string, text: string, options?: PostOptions): Promise<Posted>
  /** Sends: gives a post that is published another text. */
  edit(page: string, post: string, text: string): Promise<void>
  /** Sends: posts a draft, or what is scheduled, now. */
  publish(page: string, post: string): Promise<void>
  /** Sends: schedules a draft, or gives what is scheduled another time. */
  schedule(page: string, post: string, time: string): Promise<void>
  /** Changes: makes what is scheduled a draft again. */
  unschedule(page: string, post: string): Promise<void>
  /** Sends: deletes a post, also one that is scheduled or a draft. Only sends when others could see it. */
  delete(page: string, post: string): Promise<void>
  /** The A/B tests of a page, the latest first. How each of their posts does is in `postStats`. */
  abTests(page: string): Promise<AbTest[]>
  /**
   * Sends: posts 2 to 4 variants at once, and shows each to some of the people. The one that does best is what the page shows after the
   * test. Answers with the `id` of the test.
   */
  abTest(page: string, variants: Variant[], options?: AbTestOptions): Promise<string>
  /** Sends: ends an A/B test and deletes it, with its posts. By its `id`. */
  deleteAbTest(page: string, test: string): Promise<void>
}

export interface PostsOptions {
  /** `published` unless given. */
  state?: State
  /** 20 unless given, and 50 at most. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export type State = 'published' | 'scheduled' | 'draft'

export interface StatsOptions {
  /** The last 7, 28 or 90 days: 28 unless given. */
  days?: number
  /** Tells each day apart as well. */
  daily?: boolean
}

export interface PostOptions {
  /** Pictures of the session, 10 at most. */
  photos?: string[]
  /** A video of the session, and no `photos` then. */
  video?: string
  /** The title of the video. */
  title?: string
  /** A picture that the video is shown with before it plays. */
  cover?: string
  /** Subtitles of the video, a file `.srt`. */
  subtitles?: string
  /** That of the subtitles, such as `en` or `pt-BR`. */
  language?: string
  /** The `id` of one of `playlists()`, for the video. */
  playlist?: string
  /** An address, which is shown with its picture. Not together with `photos` or `video`. */
  link?: string
  /** Such as `2026-12-24T18:30:00Z`, 20 minutes ahead or more. */
  schedule?: string
  draft?: boolean
  /** Tells people that the pictures or the video are made with AI. Facebook wants to know it of what looks real. */
  madeWithAi?: boolean
}

export interface Page {
  id: string
  name: string
  picture: string | null
}

export interface Post {
  id: string
  state: State
  /** Of a published video that has a title, that. */
  text: string
  /** As Facebook calls it, such as `TEXT`, `PHOTOS`, `VIDEOS`, `REELS` or `LINKS`. Null where it says nothing. */
  type: string | null
  /** For `facebook`. Only what is published has one. */
  url: string | null
  created: string | null
  /** When it is posted. */
  scheduled: string | null
  picture: string | null
  /** These are null for what isn’t published, and where Facebook doesn’t say it. */
  views: number | null
  viewers: number | null
  reactions: number | null
  comments: number | null
  shares: number | null
  linkClicks: number | null
}

export interface Posted {
  /** Null for what is published or has a video: `posts(page)` has it, with a video a bit later. */
  id: string | null
  state: State
}

/** Null: Facebook doesn’t say it. */
export interface Numbers {
  views: number | null
  viewers: number | null
  interactions: number | null
  visits: number | null
  linkClicks: number | null
  newFollowers: number | null
}

export interface Stats {
  total: Numbers
  /** By how many percent each is more, or less, than in the days before. */
  change: Numbers
  /** Empty unless asked for with `daily`. */
  days: ({ day: string } & Numbers)[]
}

export interface Share {
  name: string
  percent: number
}

/** Null: Facebook doesn’t say it. */
export interface PostStats {
  views: number | null
  viewers: number | null
  interactions: number | null
  comments: number | null
  shares: number | null
  saves: number | null
  linkClicks: number | null
  newFollowers: number | null
  /** How long a video was watched, by all of them, and by each on average. */
  watchedSeconds: number | null
  averageSeconds: number | null
  reactions: {
    like: number
    love: number
    care: number
    haha: number
    wow: number
    sad: number
    angry: number
  }
}

export interface Earnings {
  /** Whether the page has a way to earn money that is set up. */
  active: boolean
  /** As Facebook estimates it, in the currency of the page. Null where the page has nothing of it. */
  total: number | null
  ads: number | null
  stars: number | null
  /** From Facebook’s program for those who make content. */
  program: number | null
}

export interface Playlist {
  id: string
  title: string
  videos: number | null
}

export interface CommentsOptions {
  /** 10 unless given, and 50 at most. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
  newest?: boolean
  answersTo?: string
}

export interface Comment {
  id: string
  url: string | null
  text: string
  author: { id: string; name: string; url: string } | null
  date: string | null
  picture: string | null
  reactions: number
  /** How many answers there are to it. */
  answers: number
}

export interface Comments {
  comments: Comment[]
  next: string | null
}

export interface PostedComment {
  id: string
  url: string | null
}

export interface Copyright {
  /** Whether nothing was found. */
  passed: boolean
  claims: { title: string; owner: string }[]
}

/** What `post` takes. The variants differ in something, such as the text, the title or the cover. */
export interface Variant {
  text?: string
  photos?: string[]
  video?: string
  title?: string
  cover?: string
  link?: string
}

export interface AbTestOptions {
  /** What the user calls it. */
  name?: string
  /** What the best one has the most of: `views` unless given. */
  measures?: Measure
  /** How long it takes, from half an hour to 24, and 2 unless given. */
  hours?: number
}

export type Measure = 'views' | 'viewers' | 'reactions' | 'comments' | 'shares' | 'linkClicks'

export interface AbTest {
  id: string
  name: string
  state: 'running' | 'ended' | 'scheduled' | 'draft' | 'processing' | 'cancelled' | 'failed'
  /** Null for something that Business Suite has no name for here. */
  measures: Measure | null
  hours: number | null
  created: string | null
  /** The `id` of each variant, as they were given. */
  posts: string[]
}
