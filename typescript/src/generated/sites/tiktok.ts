// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Someone is given by their username, with or without `@`, or by the address of their profile. A video is given by its address or its
 * `id`, and a post of photos is one too.
 */
export interface TikTok {
  /** Who the browser is signed in as. */
  me(): Promise<Me>
  /** Someone on TikTok, by their username. */
  profile(username: string): Promise<Profile>
  /** What someone posted, the latest first, after what they pinned. */
  videos(username: string, options?: Paging): Promise<Videos>
  /** A video, with its sound and what the user did with it. */
  read(video: string): Promise<FullVideo>
  /** The comments on a video, or the replies to one of them: `replyTo` is its `id`. TikTok chooses the order. */
  comments(video: string, options?: Paging & { replyTo?: string }): Promise<Comments>
  /** Searches videos by words, or by a hashtag such as `#flowers`. TikTok chooses the order. */
  search(query: string, options?: Paging): Promise<Videos>
  /** Searches people by their name. TikTok gives 10 at a time. */
  searchUsers(query: string, options?: { after?: string }): Promise<People>
  /** What TikTok suggests on its page “Explore”. The next call can have others. */
  explore(options?: { limit?: number }): Promise<Video[]>
  /** Whom someone follows, if they show it. */
  following(username: string, options?: Paging): Promise<People>
  /** Who follows someone, if they show it. */
  followers(username: string, options?: Paging): Promise<People>
  /** What the user liked, the latest first. */
  liked(options?: Paging): Promise<Videos>
  /** What the user saved, the latest first. */
  saved(options?: Paging): Promise<Videos>
  /** What TikTok told the user about, the latest first. It stays unread. */
  notifications(options?: Paging): Promise<{ notifications: Notification[]; next: string | null }>
  /** Puts a video into the folder of the session, as MP4: `tiktok.download(id, 'video.mp4')`. */
  download(video: string, path: string): Promise<void>
  /** Changes: saves a video, which only the user sees. */
  save(video: string): Promise<void>
  /** Changes: takes a video out of what is saved. */
  unsave(video: string): Promise<void>
  /** Sends: likes a video. Its author hears of it. */
  like(video: string): Promise<void>
  /** Sends: takes the like back. */
  unlike(video: string): Promise<void>
  /** Sends: comments on a video, or replies to a comment: `replyTo` is its `id`. 150 characters at most. */
  comment(video: string, text: string, options?: { replyTo?: string }): Promise<{ id: string; url: string }>
  /** Sends: deletes a comment of the user, or one on their video, by its `id`. */
  deleteComment(video: string, comment: string): Promise<void>
  /** Sends: likes a comment, by its `id`. Who wrote it hears of it. */
  likeComment(video: string, comment: string): Promise<void>
  /** Sends: takes the like of a comment back. */
  unlikeComment(video: string, comment: string): Promise<void>
  /** Sends: follows someone, who hears of it. Someone whose account is private is asked first. */
  follow(username: string): Promise<void>
  /** Sends: follows someone no longer, or takes the request back. Nobody is told, but they can see it. */
  unfollow(username: string): Promise<void>
}

export interface Paging {
  /** About how many, 30 at most, and 20 unless given. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

/** `public`: everyone, or who follows the user when their account is private. `friends`: who follows the user and is followed back. */
export type Visibility = 'public' | 'friends' | 'private'

export interface Author {
  username: string
  name: string
  url: string
}

export interface Me extends Author {
  id: string
  picture: string | null
}

export interface Person extends Author {
  id: string
  bio: string
  picture: string | null
  verified: boolean
  /** Null: TikTok doesn’t say it there. */
  followers: number | null
}

export interface Profile extends Person {
  /** The address in their profile. */
  website: string | null
  following: number
  videos: number
  /** Of all of their videos. */
  likes: number
  /** Only who follows them sees what they post. */
  private: boolean
  /** Whether the user follows them. */
  followed: boolean
  /** Whether they follow the user. */
  followsYou: boolean
}

export interface Video {
  id: string
  url: string
  author: Author
  text: string
  published: string | null
  /** In seconds. Null for photos. */
  duration: number | null
  cover: string | null
  /** The addresses of the pictures, when it isn’t a video. They work for some hours. */
  photos: string[]
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
}

export interface FullVideo extends Video {
  sound: { title: string; author: string } | null
  visibility: Visibility
  /** Whether the user liked it. */
  liked: boolean
  /** Whether the user saved it. */
  saved: boolean
}

export interface Videos {
  videos: Video[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface People {
  people: Person[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface Comment {
  id: string
  author: Author
  text: string
  sent: string | null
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
  type: 'follow' | 'followRequest' | 'like' | 'comment' | 'mention' | 'other'
  time: string | null
  read: boolean
  /** Null: TikTok itself. */
  from: Author | null
  /** The `id` of the video that it is about. */
  video: string | null
  comment: { id: string; text: string } | null
}

/**
 * The user’s own account, as TikTok Studio has it. A video is given by its address or its `id`, and a post of photos is one too. What
 * TikTok has no numbers for, or shows only from 100 viewers or followers on, is null or empty. Shares go from 0 to 1.
 */
export interface TikTokStudio {
  /**
   * The user’s own videos, the latest first unless `by` says otherwise, with who can see them. Those that are scheduled are among them,
   * and a new one after about 10 seconds.
   */
  myVideos(options?: Paging & { by?: VideoOrder; visibility?: Visibility }): Promise<MyVideos>
  /** How a video of the user did. */
  videoStats(video: string): Promise<VideoStats>
  /** Who saw a video of the user. */
  videoViewers(video: string): Promise<VideoViewers>
  /** How many still watched a video of the user at each moment of it, and where they liked it. */
  retention(video: string): Promise<Retention>
  /** How the user’s account did in the last `days`, 7 unless given and 365 at most, and in as many days before. */
  stats(options?: { days?: number }): Promise<Stats>
  /** The user’s videos that did best in the last days, by one of their numbers: `views` unless given. */
  topVideos(options?: Period & { by?: TopBy }): Promise<TopVideo[]>
  /** What people searched for when they found the user’s videos, in the last days, or one of these videos. The most first. */
  searchTerms(options?: Period & { video?: string }): Promise<{ term: string; share: number }[]>
  /** Who saw the user’s videos in the last days. */
  myViewers(options?: Period): Promise<Viewers>
  /** Who follows the user, with how it changed in the last days. */
  myFollowers(options?: Period): Promise<Followers>
  /** What the user earned with TikTok’s programs, such as Creator Rewards, as TikTok estimates it. */
  earnings(): Promise<Earnings>

  /**
   * The comments on all of the user’s videos, the latest first. `answered`: whether the user replied to them. `byFollowers`: whether
   * who wrote them follows the user. `since` and `until`: `2026-12-24T18:30:00Z`. The reply is `tiktok.comment(video, text, { replyTo: unknown })`.
   */
  commentsOnMine(options?: Paging & CommentFilter): Promise<CommentsOnMine>

  /**
   * Sends: posts a video of the session, such as an MP4, or up to 35 photos in their order: JPG, PNG or WebP. Only sends when others can
   * see it: with `private` nobody can but the user. TikTok Studio does it in the background, which can take many minutes for a large one.
   */
  post(files: string | string[], options: Post): Promise<Posted>
  /** Sends: changes the caption of a post, or whether others can comment on it or use it. TikTok takes a new caption only now and then. */
  edit(video: string, changes: PostChanges): Promise<void>
  /** Sends: changes who can see a video of the user. */
  changeVisibility(video: string, visibility: Visibility): Promise<void>
  /** Sends: puts a public video first on the user’s profile, where TikTok has room for 3. */
  pin(video: string): Promise<void>
  /** Sends: takes a video from the first places of the user’s profile. */
  unpin(video: string): Promise<void>
  /**
   * Sends: deletes a video of the user, or calls off a scheduled one. Only sends when others could see it. TikTok’s app has it under
   * “Recently deleted” for a while.
   */
  delete(video: string): Promise<void>
  /** Whether a sound in a video of the user breaks a copyright. To know it before others see it, post it as `private` first. */
  checkSound(video: string): Promise<SoundCheck>
  /** What the user began in TikTok Studio and didn’t post, for as long as TikTok keeps it. */
  drafts(): Promise<PostDraft[]>
  /** Changes: deletes a draft, by its `id`. It is gone for good. */
  deleteDraft(draft: string): Promise<void>

  /** The playlists of the user. TikTok gives them to some accounts only. */
  playlists(options?: Paging): Promise<{ playlists: Playlist[]; next: string | null }>
  /** Sends: makes a playlist, which others see once a public video is in it. 25 characters at most. */
  createPlaylist(name: string): Promise<Playlist>
  /** Sends: puts public videos of the user into a playlist, by its `id`. A video can be in one only. */
  addToPlaylist(playlist: string, videos: string | string[]): Promise<void>
  /** Sends: takes videos out of a playlist. They stay on the profile. */
  removeFromPlaylist(playlist: string, videos: string | string[]): Promise<void>

  /** What people talk about on TikTok now, the first ones first. */
  trendingTopics(options?: Paging & Trend): Promise<{ topics: Topic[]; next: string | null }>
  /** The videos that do best now. */
  trendingVideos(options?: Paging & Trend): Promise<{ videos: TrendingVideo[]; next: string | null }>
  /** Who has the most new views or followers in the last 7 days: `views` unless given. */
  trendingCreators(
    options?: Paging & Trend & { by?: 'views' | 'followers' },
  ): Promise<{ creators: TrendingCreator[]; next: string | null }>
  /** The sounds that many use now. */
  trendingSounds(options?: Paging): Promise<Sounds>
  /** Sounds from TikTok’s royalty-free library: those with these words, or the most used ones. */
  freeSounds(query?: string, options?: Paging): Promise<Sounds>
}

export type VideoOrder = 'date' | 'views' | 'likes' | 'comments'
export type TopBy = 'views' | 'likes' | 'comments' | 'newFollowers' | 'newViewers'
export interface Period {
  /** The last 7, 28, 60 or 365 days, counted back from yesterday: 7 unless given. */
  days?: number
}

export interface MyVideos {
  videos: MyVideo[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface MyVideo {
  id: string
  url: string
  text: string
  /** Null: TikTok has it in another way, such as for ads only. */
  visibility: Visibility | null
  /** When it was posted, or will be. */
  published: string | null
  scheduled: boolean
  /** In seconds. */
  duration: number | null
  cover: string | null
  pinned: boolean
  /** TikTok still looks at whether it may be shown. */
  inReview: boolean
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
}

export interface VideoStats {
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
  /** In seconds, by everyone together. What TikTok has no numbers for yet is null. */
  watched: number | null
  /** In seconds, on average. */
  averageWatched: number | null
  /** How many saw all of it, from 0 to 1. */
  finished: number | null
  newFollowers: number | null
  /** Where those came from who saw it, each from 0 to 1: `{ 'For You': 0.8, Search: 0.2 }`. */
  sources: Record<string, number>
  /** The first 7 days after it was posted, as far as they are over. */
  firstDays: {
    views: number | null
    likes: number | null
    comments: number | null
    shares: number | null
    saves: number | null
    newFollowers: number | null
    finished: number | null
  }[]
}

export interface Audience {
  genders: Record<string, number>
  ages: Record<string, number>
  /** The most first. */
  countries: { name: string; share: number; cities: { name: string; share: number }[] }[]
}

export interface VideoViewers extends Audience {
  viewers: number | null
  /** The share of them who saw nothing of the user before. */
  new: number | null
  /** The share of them who follow the user. */
  followers: number | null
}

export interface Retention {
  /** The share that still watched, by the second. */
  watching: { second: number; share: number }[]
  /** The share of all likes that came then. */
  likes: { second: number; share: number }[]
}

export interface Totals {
  views: number | null
  profileViews: number | null
  likes: number | null
  comments: number | null
  shares: number | null
  /** Those who left are taken off. */
  newFollowers: number | null
}

export interface Stats {
  /** Now. */
  followers: number | null
  /** All of these days together. */
  total: Totals
  /** As many days before them. Null: more than 182 days, as TikTok has numbers for a year. */
  before: Totals | null
  /** The earliest first, until yesterday. TikTok needs a day or two to count, and has null until then. */
  days: (Totals & { date: string; followers: number | null })[]
}

export interface TopVideo {
  id: string
  url: string
  text: string
  published: string | null
  cover: string | null
  /** In the last 7 days. */
  newViews: number
  /** Since it was posted. */
  views: number
}

export interface Activity {
  /** How many were on TikTok at each hour of the day, in UTC, from midnight on. Of the last day that TikTok has counted. */
  hours: number[]
}

export interface Viewers extends Audience, Activity {
  viewers: number | null
  viewersBefore: number | null
  newViewers: number | null
  newViewersBefore: number | null
}

export interface Followers extends Audience, Activity {
  followers: number | null
  /** The earliest first, until yesterday. */
  days: { date: string; followers: number | null; new: number | null }[]
}

export interface Earned {
  last7: number
  last30: number
  last60: number
}

export interface Earnings {
  /** `USD` */
  currency: string
  total: Earned
  /** Each program of TikTok that the user is in. */
  programs: (Earned & { name: string })[]
  /** The earliest first. */
  days: { date: string; amount: number }[]
}

export interface CommentFilter {
  /** Only on this video. */
  video?: string
  /** Only with these words. */
  words?: string
  answered?: boolean
  byFollowers?: boolean
  /** How many follow who wrote them. */
  size?: 'under1K' | '1Kto10K' | '10Kto100K' | 'over100K'
  since?: string
  until?: string
}

export interface CommentsOnMine {
  comments: {
    id: string
    author: Author
    text: string
    sent: string | null
    likes: number
    replies: number
    /** Whether the user liked it. */
    liked: boolean
    video: { id: string; url: string; text: string }
  }[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface Post {
  /** Who can see it, which has to be said each time. */
  visibility: Visibility
  /** With its hashtags, 4,000 characters at most. */
  caption?: string
  /** Of photos: 90 characters at most. */
  title?: string
  /** Whether others can comment on it: yes, unless given. */
  comments?: boolean
  /** Whether others can use it for a duet, a stitch and the like: no, unless given. TikTok only allows it for what is public. */
  reuse?: boolean
  /**
   * When TikTok is to post it: `2026-12-24T18:30:00Z`. A time in steps of 5 minutes, from 15 minutes to 10 days ahead. What is private
   * can’t be scheduled.
   */
  schedule?: string
  /** The moment of a video that is its cover, in seconds. */
  cover?: number
  /** The sound of photos: the `id` of one of `tiktok.freeSounds()` or `tiktok.trendingSounds()`. */
  sound?: string
  /** Marks it as made with AI. TikTok wants it for what looks real and isn’t. */
  madeWithAi?: boolean
  /**
   * Says that it is advertising: for the user’s own brand, or `paid` by someone else, which can’t be private. TikTok then lets it be
   * changed and deleted only in its app.
   */
  promotes?: 'ownBrand' | 'paid'
}

export interface Posted {
  id: string
  url: string
}

export interface PostChanges {
  caption?: string
  comments?: boolean
  reuse?: boolean
}

export interface SoundCheck {
  ok: boolean
  /** What it found. The parts are in seconds. */
  found: { title: string; parts: { from: number; to: number }[] }[]
}

export interface PostDraft {
  id: string
  kind: 'video' | 'photos'
  title: string
  caption: string
  /** In seconds. */
  duration: number | null
  cover: string | null
  updated: string | null
  /** When TikTok deletes it. */
  expires: string | null
}

export interface Playlist {
  id: string
  name: string
  videos: number
}

export interface Trend {
  /** `All` unless given. */
  country?: TrendCountry
  /** `All` unless given. */
  category?: TrendCategory
}
export type TrendCountry =
  | 'All'
  | 'AU'
  | 'BR'
  | 'CA'
  | 'DE'
  | 'ES'
  | 'FR'
  | 'GB'
  | 'ID'
  | 'IT'
  | 'JP'
  | 'KR'
  | 'MX'
  | 'PH'
  | 'US'
export type TrendCategory =
  | 'All'
  | 'Auto'
  | 'Beauty'
  | 'Education'
  | 'Entertainment'
  | 'Family'
  | 'Horror'
  | 'Lifestyle'
  | 'Nature'
  | 'Performance'
  | 'Society'
  | 'Sport'
  | 'Talents'

export interface Topic {
  id: string
  title: string
  text: string
  /** From 1 on. */
  rank: number
  views: number
  /** Some of the videos about it. */
  videos: { id: string; text: string; views: number; likes: number }[]
}

export interface TrendingVideo {
  id: string
  url: string
  author: Author
  text: string
  cover: string | null
  views: number
  likes: number
}

export interface TrendingCreator extends Author {
  bio: string
  followers: number
  verified: boolean
}

export interface Sound {
  id: string
  title: string
  author: string
  /** In seconds. */
  duration: number
  /** How many videos have it. */
  used: number
  /** Whether it may be used in advertising. */
  commercial: boolean
  /** Its file, which works for some hours. */
  file: string | null
}

export interface Sounds {
  sounds: Sound[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}
