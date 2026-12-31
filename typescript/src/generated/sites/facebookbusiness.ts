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
  /** Who follows a page: in how many of 100 cases they are from a country or a city, or of an age. Facebook tells it once there are enough. */
  audience(page: string): Promise<Audience>
  /** How a page does next to others of its kind. */
  benchmark(page: string): Promise<Benchmark>
  /** What Facebook lets a page do: whether it recommends it, whether it broke rules, and whether it may earn money. */
  status(page: string): Promise<Standing>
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
  /** The comments that ask something, as Facebook sees it, on the latest videos of a page. `comment()` answers them. */
  questions(page: string): Promise<Question[]>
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
   * nobody sees but who manages the page. A video becomes a reel. More `subtitles` come with `setSubtitles` afterwards.
   */
  post(page: string, text: string, options?: PostOptions): Promise<Posted>
  /** Sends: gives a post another text, also a draft, or one that is scheduled and stays so. Only sends when others could see it. */
  edit(page: string, post: string, text: string): Promise<void>
  /** Sends: gives the video of a post another title or cover. Only sends when others could see it. */
  editVideo(page: string, post: string, changes: VideoChanges): Promise<void>
  /** The subtitles of the video of a post, and whether Facebook offers them to who watches it. */
  subtitles(page: string, post: string): Promise<Subtitles[]>
  /**
   * Sends: gives the video of a post subtitles in a language, a file `.srt` of the session, instead of those that it has in it. Only sends when
   * others could see it.
   */
  setSubtitles(page: string, post: string, language: string, file: string): Promise<Subtitles[]>
  /** Sends: deletes the subtitles that the video of a post has in a language. Only sends when others could see it. */
  deleteSubtitles(page: string, post: string, language: string): Promise<void>
  /**
   * Sends: posts a draft, or what is scheduled, now. Answers with the post, which has another `id` from then on, as its video does. Null:
   * Facebook doesn’t list it yet, and `posts(page)` has it later. What is scheduled gets another one as well once it is posted: it is the one in
   * `posts(page)` that was `created` at that time.
   */
  publish(page: string, post: string): Promise<Post | null>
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
  /** A comment of the page, which is there from the beginning. */
  firstComment?: string
  /** These are for a video. Whether others can show it on their sites: they can, unless given. */
  embed?: boolean
  /** Whether others can make reels with it and its sound. */
  remix?: boolean
  /** Words that only who manages the page sees, to find it by. */
  labels?: string[]
  /** What it is called in a system of the user’s own. */
  externalId?: string
  /** Whether Facebook writes subtitles from what is said in it. */
  autoSubtitles?: boolean
  /** A question to who watches it, with 2 to 4 answers. */
  poll?: { question: string; options: string[] }
}

export interface VideoChanges {
  title?: string
  /** A picture of the session. */
  cover?: string
}

export interface Subtitles {
  /** Such as `en-US`. */
  language: string
  /** Facebook wrote them from what is said. */
  automatic: boolean
  /** Whether people get them when they watch it, signed in or not. Null: Facebook shows it to nobody else, as a draft. */
  offered: boolean | null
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
  video: { id: string; title: string | null } | null
  /** These are null for what isn’t published, and where Facebook doesn’t say it. */
  views: number | null
  viewers: number | null
  reactions: number | null
  comments: number | null
  shares: number | null
  linkClicks: number | null
}

export interface Posted {
  /** Null: it is there, and Facebook doesn’t list it yet. `posts(page)` has it later. */
  id: string | null
  state: State
}

/** Null: Facebook doesn’t say it. */
export interface Numbers {
  views: number | null
  viewers: number | null
  /** Of three seconds or more. */
  videoViews: number | null
  /** For how long people watched its videos. */
  watchedSeconds: number | null
  interactions: number | null
  reactions: number | null
  visits: number | null
  linkClicks: number | null
  newFollowers: number | null
  lostFollowers: number | null
  /** The new ones without those that it lost. */
  netFollowers: number | null
}

export interface Stats {
  total: Numbers
  /** By how many percent each is more, or less, than in the days before. */
  change: Numbers
  /** How many were from its followers, and how many from others. */
  views: Split
  interactions: Split
  /** Empty unless asked for with `daily`. */
  days: ({ day: string } & Numbers)[]
}

export interface Split {
  followers: number | null
  others: number | null
}

/** Null: Facebook has too few followers to tell it. */
export interface Audience {
  followers: number | null
  countries: Share[] | null
  cities: Share[] | null
  ages: AgeShare[] | null
}

export interface Share {
  name: string
  percent: number
}

/** Null: they didn’t say it. */
export type Gender = 'men' | 'women' | null

export interface AgeShare {
  /** Such as `25-34`. */
  ages: string
  gender: Gender
  percent: number
}

/** All but `followers` is of the last 28 days. */
export interface Benchmark {
  /** Of what kind the others are, in the language of the user. */
  among: string | null
  followers: Compared | null
  newFollowers: Compared | null
  interactions: Compared | null
  posts: Compared | null
}

/** `p25`: a quarter of the others has less than this. `p50`: half of them, and `p75`: three quarters. */
export interface Compared {
  page: number | null
  p25: number | null
  p50: number | null
  p75: number | null
}

/** Null: Facebook doesn’t say it. */
export interface Standing {
  /** Whether Facebook shows it to people who don’t follow it. */
  recommended: boolean | null
  /** Whether it broke rules that it has to keep to earn money. */
  violations: boolean | null
  monetization: {
    /** As Facebook calls it, such as `eligible`. */
    state: string | null
    /** What Facebook tells the user about it, in their language. */
    title: string | null
    text: string | null
    /** The ways to earn money that it has, as Facebook calls them, such as `stars`. */
    active: string[]
    /** Those that it could set up. */
    available: string[]
    /** Facebook’s program for those who make content. */
    program: 'active' | 'invited' | 'none'
  }
  /** Whether it can have A/B tests. */
  abTests: boolean | null
}

/** Null: Facebook doesn’t say it. */
export interface PostStats {
  views: number | null
  /** Those of the `views` that nobody paid for, and those from ads. */
  organicViews: number | null
  paidViews: number | null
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
  reactionCount: number | null
  /** Facebook only tells them apart for a video. */
  reactions: PostReactions | null
  /** How the views grew since it was posted, next to what the posts of the page usually had by then. */
  pace: Pace[] | null
  /** Null: it has none. */
  video: VideoStats | null
}

export interface PostReactions {
  like: number
  love: number
  care: number
  haha: number
  wow: number
  sad: number
  angry: number
}

/** `p25`, `p50` and `p75` are of the other posts of the page: a quarter, half and three quarters of them had fewer views by then. */
export interface Pace {
  /** Since it was posted. The first ones are 15 minutes apart. */
  hours: number
  views: number | null
  p25: number | null
  p50: number | null
  p75: number | null
}

export interface VideoStats {
  /** How long it is. */
  seconds: number | null
  /** Of 15 seconds or more. */
  views15Seconds: number | null
  /** For how many seconds people watched it, by what brought them there. */
  watchedFrom: WatchedFrom | null
  /** How many of 100 who began it still watch `at` a place, which is in percent of its length. */
  retention: { at: number; watching: number }[] | null
  /** Views of three seconds or more. */
  ages: { ages: string; gender: Gender; views: number }[] | null
  countries: { name: string; views: number }[] | null
}

export interface WatchedFrom {
  /** Facebook’s recommendations, and whatever isn’t one of the others. */
  recommended: number
  followers: number
  shares: number
  ads: number
  unknown: number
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
  reactions: number | null
  /** How many answers there are to it. */
  answers: number | null
}

export interface Comments {
  comments: Comment[]
  next: string | null
}

export interface Question extends Comment {
  /** The `id` of the post that it is on. Null: it isn’t among the latest 50. */
  post: string | null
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
  /** The `id` of a draft with a video, which is posted as it is. A variant with it has nothing else. */
  post?: string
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
  /** The `id` of each variant, as they were given. A draft has another one here than before. */
  posts: string[]
  /** How often each of them was shown so far, in the same order. */
  impressions: (number | null)[]
}
