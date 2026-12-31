// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * The user’s own channel, as YouTube Studio has it. What anyone can see of videos and channels is in `youtube`. A video is given by its
 * address or its id. Times are in ISO 8601, and days are those of California, as in Studio.
 */
export interface YouTubeStudio {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** The channels of all these accounts. Everything here is about the first account’s own unless `channel` says which one. */
  channels(): Promise<ManagedChannel[]>
  /** The channel that everything here is about. */
  channel(options?: Place): Promise<Channel>
  /**
   * Whether the channel is in good standing: its strikes, how far it is from earning in the YouTube Partner Program, and what YouTube lets
   * it do.
   */
  status(options?: Place): Promise<ChannelStatus>
  /** Its videos, the latest first, with those that only the user sees. `total`: how many there are of them. */
  videos(options?: Search): Promise<{ videos: Video[]; total: number | null; next: string | null }>
  /** One of its videos, with all that is set of it, and what YouTube found in it that belongs to others. */
  read(video: string, options?: Place): Promise<VideoDetails>
  /**
   * How the channel or one video does, from how often it was shown to how long it was watched. `by` tells it apart, such as for each `day`,
   * and without it there are no `rows`. The other options narrow it, also together, such as to the sources of one video with `{ by: 'source', video }`. YouTube has the numbers of a day about
   * two days later, and those by `country` only once there are enough. What it earns with is there `by: 'earning'`.
   */
  stats(options?: StatsOptions): Promise<Stats>
  /**
   * How long people watch a video: at some seconds of it, how many percent watch then. It is more than 100 where they watch again. Empty
   * until YouTube has enough of them.
   */
  retention(video: string, options?: Place): Promise<{ second: number; percent: number }[]>
  /**
   * What is behind one source of views, the most views first. `source`: a `key` of `stats({ by: 'source' })`. `YT_SEARCH` has the words that
   * people searched for on YouTube, `EXT_URL` the other sites and apps, `YT_RELATED` the videos next to which it was suggested, `YT_CHANNEL`
   * the channels and `PLAYLIST` the playlists. Empty where YouTube has nothing more to tell.
   */
  sourceDetails(source: string, options?: SourceOptions): Promise<SourceDetail[]>
  /** The views of the last 48 hours and of the last 60 minutes, of the channel with its most viewed videos, or of one video. */
  realtime(options?: RealtimeOptions): Promise<Realtime>
  /** Who watches the channel or one video: how many people, how many of them are new, and of which age and gender. */
  audience(options?: AudienceOptions): Promise<Audience>
  /** When the viewers of the channel are on YouTube, and which other channels and videos they watch. */
  habits(options?: Place): Promise<Habits>
  /**
   * How a video does against the latest 10 of the channel, each in as much time after it came out, and against what is usual there. Null
   * until YouTube has numbers of it.
   */
  compare(video: string, options?: Place): Promise<Comparison | null>
  /**
   * What others make for the same viewers, as in Studio’s research: videos about `query`, or without it those that do better than usual
   * and new ones, for what the channel is about. A page has about 100.
   */
  research(options?: ResearchOptions): Promise<Research>
  /**
   * What people look for on YouTube around a topic, and where they find too little. Without a topic, what the viewers of the channel look
   * for. `[]` where YouTube knows of nothing.
   */
  searches(topic?: string, options?: Place): Promise<Searched[]>
  /** The latest comments on all of the videos, or on one of them: those of others, or with `own` those of the channel itself. */
  comments(options?: CommentsOptions): Promise<Comment[]>
  /** The comment that is pinned above all others on a video, as people see it. Null: none is. */
  pinnedComment(video: string, options?: Place): Promise<PinnedComment | null>
  /** The answers to a comment, the first ones first, with those of the channel itself. */
  replies(video: string, comment: string, options?: Place & { limit?: number }): Promise<Comment[]>
  /** Sends: lets everyone see a comment that YouTube holds back, one of `comments({ held: true })`. */
  approveComment(video: string, comment: string, options?: Place): Promise<void>
  /** Sends: likes a comment as the channel, or with `undo` takes it back. */
  likeComment(video: string, comment: string, options?: Undo): Promise<void>
  /** Sends: hides whoever wrote a comment from the channel. Nobody else sees what they write there, now or later. */
  hideUser(video: string, comment: string, options?: Place): Promise<void>
  /** Those who are hidden from the channel. */
  hiddenUsers(options?: Place): Promise<HiddenUser[]>
  /** Sends: shows again what a hidden user writes on the channel. `user`: the `id` of one of `hiddenUsers()`. */
  unhideUser(user: string, options?: Place): Promise<void>
  /** Sends: comments on a video as the channel. `replyTo`: the `id` of the comment that it answers. */
  comment(video: string, text: string, options?: Place & { replyTo?: string }): Promise<PostedComment>
  /** Sends: gives a comment the heart of the channel, which everyone sees, or with `undo` takes it away. */
  heart(video: string, comment: string, options?: Undo): Promise<void>
  /** Sends: pins a comment above all others, instead of the one that is there, or with `undo` lets it go. */
  pin(video: string, comment: string, options?: Undo): Promise<void>
  /** Sends: deletes a comment on a video of the channel for good, its own or that of someone else. */
  deleteComment(video: string, comment: string, options?: Place): Promise<void>
  /** The playlists of the channel, with those that only the user sees. */
  playlists(options?: Place & Paging): Promise<{ playlists: Playlist[]; next: string | null }>
  /** Sends: creates a playlist. Only sends when others can see it: it is `private` unless given. */
  createPlaylist(title: string, options?: PlaylistOptions): Promise<Playlist>
  /** Sends: puts a video at the end of a playlist, by its `id`. Only sends when others can see the playlist. */
  addToPlaylist(playlist: string, video: string, options?: Place): Promise<void>
  /** What is in a playlist, in its order, with those videos that only the user sees. */
  playlistVideos(
    playlist: string,
    options?: Place & Paging,
  ): Promise<{ videos: PlaylistVideo[]; next: string | null }>
  /** Sends: takes a video out of a playlist. The video itself stays. Only sends when others can see the playlist. */
  removeFromPlaylist(playlist: string, video: string, options?: Place): Promise<void>
  /** Sends: moves a video of a playlist to another place in it, counted from 0. Only sends when others can see the playlist. */
  moveInPlaylist(playlist: string, video: string, to: number, options?: Place): Promise<void>
  /** Sends: changes only what is given of a playlist. Only sends when others can see it, before or after. */
  updatePlaylist(playlist: string, changes: PlaylistChanges): Promise<Playlist>
  /** Sends: deletes a playlist for good. Its videos stay. Only sends when others can see it. */
  deletePlaylist(playlist: string, options?: Place): Promise<void>
  /**
   * Sends: uploads a video of the session, and sets everything about it with Studio’s own form, in the background. Only sends when
   * others can see it, now or later: it is `private` unless given. It answers when YouTube has all of the file, and before it is processed:
   * `checks` tells of that. When the connection breaks, it goes on with the rest of the file.
   */
  upload(file: string, options: UploadOptions): Promise<VideoDetails>
  /** Sends: changes only what is given of a video or a planned live stream. Only sends when others can see it, before or after. */
  update(video: string, changes: Changes): Promise<VideoDetails>
  /** Changes: takes the `schedule` of a video away, so that it stays private. */
  unschedule(video: string, options?: Place): Promise<VideoDetails>
  /**
   * What YouTube still does with a video: processing the file, and looking in it for what belongs to others and for what advertisers don’t
   * want. So one can upload it as `private`, wait here, and only then make it public. `wait`: for how many minutes at most, until it is
   * `done`. Without it, this answers at once. A long video takes YouTube from 10 minutes to hours.
   */
  checks(video: string, options?: Place & { wait?: number }): Promise<VideoChecks>
  /**
   * Sends: shows some people one title or thumbnail and others another, and keeps the one that is watched for longest. Takes 2 or 3
   * variants, and starts once the video is public. `read` has how it goes. Only sends when others can see the video. Not every channel may:
   * the user may first have to confirm in Studio who they are.
   */
  abTest(video: string, variants: Variant[], options?: Place): Promise<VideoDetails>
  /**
   * Sends: gives a video one of the variants of its A/B test, by its place among them, from 0. This ends the test when it still runs, and
   * its numbers stay. Only sends when others can see the video.
   */
  chooseVariant(video: string, variant: number, options?: Place): Promise<VideoDetails>
  /** Sends: ends the A/B test of a video and deletes it. The video keeps the title and thumbnail it has. Only sends when others can see it. */
  deleteAbTest(video: string, options?: Place): Promise<VideoDetails>
  /**
   * Sends: shows another video and a button to subscribe over the last seconds of a video, instead of what is there. `shows`: the address of
   * a video, the `latest` of the channel, the one that YouTube takes for the best `forViewer`, or `none` for no end screen. The video has 25
   * seconds or more. Only sends when others can see it.
   */
  endScreen(video: string, shows: string, options?: Place): Promise<VideoDetails>
  /**
   * Sends: gives a video an end screen of up to 4 elements, instead of what is there, and with `[]` none. One of them has to show a video or
   * a playlist. They are there over the last 20 seconds and in places that fit together, unless given. Only sends when others can see the
   * video.
   */
  setEndScreen(video: string, elements: NewEndScreenElement[], options?: Place): Promise<VideoDetails>
  /** The cards of a video: what it points to in its corner for some seconds while it plays. */
  cards(video: string, options?: Place): Promise<Card[]>
  /**
   * Sends: gives a video these cards instead of all that are there, and with `[]` none. Each shows another video or a playlist, by its
   * address or id, which others can only open when they can see it. Only sends when others can see the video.
   */
  setCards(video: string, cards: NewCard[], options?: Place): Promise<Card[]>
  /** The subtitles of a video: those of the user, and those that YouTube made by itself. */
  subtitles(video: string, options?: Place): Promise<Subtitles[]>
  /**
   * Sends: gives a video subtitles in a language, instead of those that the user has there. They come from an SRT or WebVTT file of the
   * session, or from the `text` that such a file has. YouTube then works on them for a moment. Only sends when others can see the video.
   */
  setSubtitles(video: string, language: string, from: SubtitlesFrom): Promise<Subtitles[]>
  /** Saves subtitles as a file, those of the user before YouTube’s own. `path` ends in `.srt` or `.vtt`, for one or the other form. */
  downloadSubtitles(video: string, language: string, path: string, options?: Place): Promise<void>
  /** Sends: deletes the subtitles that a video has in a language, but none of YouTube’s own. Only sends when others can see the video. */
  deleteSubtitles(video: string, language: string, options?: Place): Promise<void>
  /** The sound of a video: its own, and that in other languages, which people hear in theirs. */
  audioTracks(video: string, options?: Place): Promise<AudioTrack[]>
  /**
   * Sends: gives a video the sound of a file of the session in another language, such as MP3, WAV or M4A, instead of what the user has
   * there. It has to be as long as the video. YouTube publishes it once it looked at it, and `audioTracks` has how that goes. Only sends
   * when others can see the video. Not every channel may: `status` says it.
   */
  setAudio(video: string, language: string, file: string, options?: AudioOptions): Promise<AudioTrack[]>
  /**
   * Sends: lets people hear a sound that is a `draft`, such as one that YouTube dubbed by itself, or with `undo` no longer. What the user
   * uploaded can’t become a draft again, only be deleted.
   */
  publishAudio(video: string, language: string, options?: Undo & AudioOptions): Promise<AudioTrack[]>
  /** Sends: deletes the sound that a video has in another language than its own. Only sends when others can see the video. */
  deleteAudio(video: string, language: string, options?: AudioOptions): Promise<void>
  /** Title and description of a video in other languages. YouTube shows people those in theirs. */
  translations(video: string, options?: Place): Promise<Translation[]>
  /**
   * Sends: sets title and description of a video in another language than its own, instead of what is there. Only sends when others can see
   * the video.
   */
  translate(video: string, language: string, texts: TranslationTexts): Promise<Translation>
  /** Sends: deletes title and description in a language that the video was translated into. Only sends when others can see the video. */
  deleteTranslation(video: string, language: string, options?: Place): Promise<void>
  /** The posts of the channel, the latest first. `scheduled`: those that are still to come, instead of those that people can see. */
  posts(options?: Place & Paging & { scheduled?: boolean }): Promise<{ posts: Post[]; next: string | null }>
  /** Sends: writes a post on the channel, which YouTube also shows to subscribers. With an `image`, a `poll`, or neither. */
  createPost(text: string, options?: PostOptions): Promise<Post>
  /** Sends: deletes a post of the channel for good, by its `id`. Only sends when others can see it. */
  deletePost(post: string, options?: Place): Promise<void>
  /** How the channel presents itself, and what applies to its new videos and comments. */
  settings(options?: Place): Promise<ChannelSettings>
  /**
   * Sends: changes only what is given of the settings. Only `keywords`, `uploads`, `blockedWords` and `holdLinks` send nothing, as nobody
   * else sees them. For `name`, `handle` and `picture`, YouTube wants the user to have signed in not long ago, and this says so when they
   * have to do it again.
   */
  updateSettings(changes: SettingsChanges): Promise<ChannelSettings>
  /**
   * Sends: plans a live stream, which the user then opens in Studio to go live. Only sends when others can see that it is planned: it is
   * `private` unless given. `update` changes it, also when it `starts`, and `delete` deletes it. YouTube wants the user to have signed in
   * not long ago, and this says so when they have to do it again.
   */
  planLiveStream(title: string, options: StreamOptions): Promise<LiveStream>
  /** The live streams of the channel, the latest first: planned, live and ended ones. */
  liveStreams(
    options?: Place & Paging & { state?: StreamState },
  ): Promise<{ streams: LiveStream[]; next: string | null }>
  /** Sends: deletes a video for good. Only sends when others can see it. */
  delete(video: string, options?: Place): Promise<void>
}

export interface Place {
  /** One of `channels()`, by its id, its `@handle` or its address. The account’s own unless given. */
  channel?: string
  /** The number that the account has in Google’s addresses. Unless given, it is the one that has the `channel`, or 0 without one. */
  account?: number
}

export interface Paging {
  /** 30 unless given, and 100 at most. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export interface Search extends Place, Paging {
  /** Only these. Those that are scheduled are `private` until then. */
  state?: Visibility | 'draft'
  /** Words in the title. */
  query?: string
}

export interface Days {
  /** The first day, `2026-12-01`, and 28 days before the last unless given. */
  from?: string
  /** The last day. Yesterday unless given. */
  to?: string
}

export type Kind = 'video' | 'short' | 'live' | 'post'

/** What of the channel is counted, and all of it unless given. */
export interface Only {
  video?: string
  kind?: Kind
  /** The `id` of one of `playlists()`: what was watched in it. */
  playlist?: string
  /** In two letters, `US`. */
  country?: string
  /** As in a `key` by `device`, `MOBILE`. */
  device?: string
  /** Whether those who watch are subscribed. */
  subscribed?: boolean
}

/** One of `Numbers`. */
export type Sort =
  | 'views'
  | 'watchedSeconds'
  | 'revenue'
  | 'rpm'
  | 'adSpend'
  | 'adViews'
  | 'playbackCpm'
  | 'ads'
  | 'cpm'
  | 'subscribers'
  | 'impressions'
  | 'clickRate'
  | 'averageSeconds'
  | 'impressionViews'
  | 'impressionSeconds'
  | 'secondsPerImpression'
  | 'shortsShown'
  | 'shortsWatchRate'
  | 'engagedViews'
  | 'subscribersGained'
  | 'subscribersLost'
  | 'dislikes'
  | 'averagePercent'
  | 'likes'
  | 'comments'
  | 'shares'

export interface StatsOptions extends Place, Days, Only {
  /** As in a `key` by `source`, `YT_SEARCH`. */
  source?: string
  /**
   * What the channel earns with: a `key` by `earning`, such as `ADS` on videos, `SHORTS_FEED_ADS_REVENUE`, `YOUTUBE_RED` for YouTube
   * Premium and `SHORTS_SUBSCRIPTIONS_REVENUE` for that on Shorts, `TRANSACTIONS_MEMBERSHIP`, or `TRANSACTIONS_BUY_BUCKET`,
   * `TRANSACTIONS_SUPER_STICKERS` and `TRANSACTIONS_SUPER_VOD` for Super Chat, Super Stickers and Super Thanks. It has only `revenue`.
   */
  earning?: string
  /**
   * `place`: where it was played, such as in the feed of Shorts or on other sites. `system`: the one of the device. `subtitles`: the
   * language of those that were on, empty for none. `audio`: that of the sound. `titles`: that in which people saw the title. `loyalty`: how
   * often people watched the channel lately. `subscribedFrom`: where people subscribed or left. `sharedTo`: the app or site. There are no
   * `impressions`, nor what came of them, by `place`, by these languages and by the last two, and only `revenue` by `earning`.
   */
  by?:
    | 'day'
    | 'week'
    | 'month'
    | 'video'
    | 'kind'
    | 'playlist'
    | 'source'
    | 'place'
    | 'country'
    | 'city'
    | 'device'
    | 'system'
    | 'subscribed'
    | 'subtitles'
    | 'audio'
    | 'titles'
    | 'earning'
    | 'loyalty'
    | 'subscribedFrom'
    | 'sharedTo'
  /** Which number is to be the highest first. `views` unless given, `revenue` with `earning`, and for days, weeks and months the time. */
  sort?: Sort
  /** At most this many `rows`, up to 1000. */
  limit?: number
}

export interface SourceOptions extends Place, Days, Only {
  /** Which number is to be the highest first, and `views` unless given. */
  sort?: Sort
  /** 50 unless given, and 500 at most. */
  limit?: number
}

export interface RealtimeOptions extends Place {
  video?: string
  /** How many videos: 10 unless given, and 50 at most. */
  limit?: number
}

export interface AudienceOptions extends Place, Days {
  video?: string
}

export interface ResearchOptions extends Place {
  /** What the videos are to be about. */
  query?: string
  /** Without it, there are only videos where a `query` is given, and both elsewhere. */
  kind?: 'video' | 'short'
  /** How long ago they came out at most. */
  published?: 'week' | 'month' | 'quarter' | 'year'
  /** Where to go on: `next` of the answer before. It is for the same search, so nothing else is given then. */
  after?: string
}

export interface CommentsOptions extends Place {
  video?: string
  /** Words in them. */
  query?: string
  /** Only those that the user didn’t answer or like. */
  unanswered?: boolean
  /** Those that YouTube holds back until the user has looked at them. */
  held?: boolean
  /** Those that the channel itself wrote, and only them. */
  own?: boolean
  /** 10 unless given, and 200 at most. */
  limit?: number
}

export interface Undo extends Place {
  undo?: boolean
}

export interface PlaylistOptions extends Place {
  description?: string
  visibility?: Visibility
  /** What is in it from the start. */
  videos?: string[]
}

export interface PlaylistChanges extends Place {
  title?: string
  description?: string
  visibility?: Visibility
}

/** All of them have a title, a thumbnail or both. */
export interface Variant {
  title?: string
  /** A PNG or JPEG file, as for `upload`, or `current` for the one that the video has. */
  thumbnail?: string
}

export type Visibility = 'private' | 'unlisted' | 'public'

export type Category =
  | 'film'
  | 'autos'
  | 'music'
  | 'pets'
  | 'sports'
  | 'travel'
  | 'gaming'
  | 'people'
  | 'comedy'
  | 'entertainment'
  | 'news'
  | 'howto'
  | 'education'
  | 'science'
  | 'nonprofits'

/** With `creativeCommons`, others may use the video in theirs. */
export type License = 'standard' | 'creativeCommons'

/**
 * Which comments appear at once: `all`, those that YouTube doesn’t doubt (`filtered`, and `strict` with more doubts), or none until the user
 * has looked at them (`held`). `paused`: no new ones. `off`: none at all.
 */
export type Commenting = 'all' | 'filtered' | 'strict' | 'held' | 'paused' | 'off'

/** What a video and a live stream both have. */
export interface StreamDetails {
  description?: string
  tags?: string[]
  /** A PNG or JPEG of the session, 2 MB at most. YouTube wants the user to have confirmed their phone number for it. */
  thumbnail?: string
  visibility?: Visibility
  /** Whether it is made for children, which the law wants to know of each video. */
  madeForKids?: boolean
  /** Tells people that what looks real in it is made or changed with AI. YouTube wants to know it. */
  madeWithAi?: boolean
  /** The language that is spoken in it, such as `en` or `pt-BR`. */
  language?: string
  category?: Category
  commenting?: Commenting
  license?: License
  /** Whether other sites may show it within their pages. */
  embedding?: boolean
  /** Whether someone paid for something in it. YouTube wants to know it, and tells people at the start. */
  paidPromotion?: boolean
  /** The day it was recorded, `2026-12-01`, or `none`. */
  recorded?: string
}

export interface Details extends StreamDetails {
  /** At most 100 characters. */
  title?: string
  /** When it becomes public, such as `2026-12-24T18:30:00Z`, to the minute. It is private until then. Not together with `visibility`. */
  schedule?: string
  /** Whether subscribers are told of it when it becomes public. */
  tellSubscribers?: boolean
}

export interface UploadOptions extends Place, Details {
  title: string
  /** `false` unless given. */
  madeForKids?: boolean
}

export interface Changes extends Place, Details {
  /** When a planned live stream begins, such as `2026-12-24T18:30:00Z`, to the minute. */
  starts?: string
}

export interface StreamOptions extends Place, StreamDetails {
  /** When it begins, such as `2026-12-24T18:30:00Z`, to the minute. */
  starts: string
  /** `false` unless given. */
  madeForKids?: boolean
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface ManagedChannel {
  id: string
  url: string
  name: string
  handle: string | null
  account: number
}

export interface Channel {
  id: string
  url: string
  title: string
  subscribers: number | null
  videos: number | null
  views: number | null
}

export interface Video {
  id: string
  url: string
  title: string
  visibility: Visibility
  /** An upload that wasn’t finished. The user can go on with it in Studio, and `update` can’t change it. */
  draft: boolean
  created: string | null
  published: string | null
  /** When it becomes public. */
  scheduled: string | null
  seconds: number | null
  views: number | null
  likes: number | null
  comments: number | null
}

export interface VideoDetails extends Video {
  description: string
  tags: string[]
  madeForKids: boolean | null
  thumbnail: string | null
  /** Whether YouTube is done with the file. */
  processed: boolean
  /** What the user told of it. Null: nothing yet. */
  madeWithAi: boolean | null
  language: string | null
  copyright: Copyright
  abTest: AbTest | null
  endScreen: EndScreen | null
  category: Category | null
  commenting: Commenting | null
  license: License | null
  embedding: boolean | null
  /** Null: nothing is chosen yet, and YouTube tells them. */
  tellSubscribers: boolean | null
  /** Null: the user didn’t say it. */
  paidPromotion: boolean | null
  recorded: string | null
  /** When it begins. Null: it is no live stream that is planned for a time. */
  starts: string | null
}

/** It has a `video` or a `playlist`. */
export interface NewCard {
  /** From when on it is there, in seconds. */
  second: number
  video?: string
  playlist?: string
  /** What people see before they open it, 30 characters at most. */
  teaser?: string
  /** What it says once it is open, 30 characters at most. */
  message?: string
}

export interface Card {
  second: number
  /** Its address. A card with neither a `video` nor a `playlist` shows something that `setCards` can’t. */
  video: string | null
  playlist: string | null
  teaser: string
  message: string
}

/** It has a `file` or a `text`. */
export interface SubtitlesFrom extends Place {
  file?: string
  text?: string
}

export interface Subtitles {
  /** Such as `en` or `pt-BR`. Null: YouTube still listens which one it is. */
  language: string | null
  /** Empty, unless the user gave them one. */
  name: string
  /** Whether YouTube made them from what it heard. */
  automatic: boolean
  state: 'published' | 'draft' | 'processing' | 'failed'
  updated: string | null
}

export interface TranslationTexts extends Place {
  title: string
  /** The one that is there unless given, and empty where there is none. */
  description?: string
}

export interface Translation {
  language: string
  title: string
  description: string
  updated: string | null
}

export interface PostOptions extends Place {
  /** A PNG or JPEG of the session, 16 MB at most. Not together with `poll`. */
  image?: string
  /** What people choose from: 2 to 4 answers of 65 characters at most. */
  poll?: string[]
  /** When people can see it, such as `2026-12-24T18:30:00Z`, to the minute. At once unless given. */
  schedule?: string
}

export interface Post {
  id: string
  url: string
  text: string
  /** Whether it is still to come. `published` says when. */
  scheduled: boolean
  published: string | null
  images: string[]
  /** The address of the one that it shows. */
  video: string | null
  /** Empty when it is none. */
  poll: { option: string; votes: number }[]
  likes: number | null
  comments: number | null
}

export interface UploadDefaults {
  title?: string
  description?: string
  tags?: string[]
  visibility?: Visibility
  category?: Category
  license?: License
}

export interface Link {
  title: string
  url: string
}

export interface Section {
  /** Such as `for you`, `recent uploads`, or `playlist` for one of the user’s choice. */
  shows: string
  title: string | null
  /** The ids of the playlists, channels or videos that the user chose for it. Empty for one that fills itself. */
  chosen: string[]
}

export interface NewSection {
  /**
   * What `settings` says of one that is there, or `popular uploads`, `live events current`, `live events upcoming`, `subscriptions` or
   * `popular clips`. For one of the user’s choice, `playlist`, `playlists` or `channels`.
   */
  shows: string
  /** Only for `playlists` and `channels`, which need one. */
  title?: string | null
  /** The id of a playlist, or those of several playlists or channels. */
  chosen?: string[]
}

export interface ChannelSettings {
  name: string
  handle: string | null
  description: string
  links: Link[]
  /** What YouTube is told that the channel is about. */
  keywords: string[]
  /** In two letters. Null: none was chosen. */
  country: string | null
  picture: string | null
  banner: string | null
  /** The video on top of its page, for people who aren’t subscribed. */
  trailer: string | null
  /** The one for subscribers, and its own title there, which is empty unless the user chose one. */
  featured: string | null
  featuredTitle: string
  /** Whether its page has a Home tab. Without it, people see the videos first. */
  homeTab: boolean
  /** What its page shows, from top to bottom. */
  sections: Section[]
  /** What new videos have in Studio until the user changes it. `upload` doesn’t take it. Null: nothing was chosen. */
  uploads: {
    title: string
    description: string
    tags: string[]
    visibility: Visibility | null
    category: Category | null
    license: License | null
  }
  /** Comments and names with one of them wait until the user has looked at them. */
  blockedWords: string[]
  /** Whether comments with a link wait as well. */
  holdLinks: boolean
}

/** What is a list takes the place of the whole list that is there. */
export interface SettingsChanges extends Place {
  /** 50 characters at most. YouTube lets it change twice in 14 days. */
  name?: string
  /** Without the `@`. YouTube lets it change twice in 14 days, and keeps the last one for the channel for 14 days. */
  handle?: string
  /** An image of the session, of 98 × 98 pixels or more, and 4 MB at most. Of one that isn’t a square, the middle is taken. */
  picture?: string
  /** An image of the session, of 2048 × 1152 pixels or more, and 6 MB at most. Of one that isn’t 16:9, the middle is taken. */
  banner?: string
  /** In two letters. What the channel may do and earn on YouTube depends on it. */
  country?: string
  /** All that the page shows below the video on top, from top to bottom. YouTube takes 12 at most. */
  sections?: NewSection[]
  description?: string
  links?: Link[]
  keywords?: string[]
  /** The address or id of a public video of the channel, or `none`. The same goes for `featured`. */
  trailer?: string
  featured?: string
  /** What stands above `featured`. */
  featuredTitle?: string
  homeTab?: boolean
  /** Only what is given of them is changed. */
  uploads?: UploadDefaults
  blockedWords?: string[]
  holdLinks?: boolean
}

export type StreamState = 'planned' | 'live' | 'ended'

export interface LiveStream {
  id: string
  url: string
  title: string
  visibility: Visibility
  state: StreamState
  /** When it is planned for. Null: it begins whenever the user sends a picture. */
  starts: string | null
  started: string | null
}

export interface EndScreen {
  /** The first one: its address, or `latest` or `forViewer`. */
  video: string | null
  subscribe: boolean
  elements: EndScreenElement[]
}

/** It has a `video`, a `playlist`, a `channel` or `subscribe`. */
export interface NewEndScreenElement {
  /** The address of a video, the `latest` of the channel, or the one that YouTube takes for the best `forViewer`. */
  video?: string
  /** Its address or id. Others can only open it when they can see it. */
  playlist?: string
  /** The id of another channel. */
  channel?: string
  /** The button to subscribe to the channel. */
  subscribe?: boolean
  /** Where it is, and how wide, in percent of the picture. */
  left?: number
  top?: number
  width?: number
  /** From and to which second of the video it is there: 5 seconds or more, and within its last 20. */
  from?: number
  to?: number
}

/** One with neither a `video`, a `playlist` nor a `channel`, and without `subscribe`, shows something that `setEndScreen` can’t. */
export interface EndScreenElement {
  video: string | null
  playlist: string | null
  channel: string | null
  subscribe: boolean
  left: number
  top: number
  width: number
  from: number
  to: number
}

/** `running`: it goes on. `unable`: YouTube couldn’t do it. */
export type CheckState = 'running' | 'done' | 'unable'

export interface VideoChecks {
  /** Nothing goes on anymore. */
  done: boolean
  /** Whether YouTube is done with the file. */
  processed: boolean
  /** `found`: something in it belongs to others, and `copyright` of `read` says what comes of that. */
  copyright: 'running' | 'clean' | 'found' | 'unable'
  /** Whether it goes against the guidelines of YouTube. Null: YouTube doesn’t look for it here. */
  guidelines: CheckState | null
  /** Whether advertisers would want it. Null: the video doesn’t earn with ads. */
  ads: CheckState | null
}

export interface AudioOptions extends Place {
  /** The sound that also describes what is to be seen, for people who can’t see it. */
  described?: boolean
}

export interface AudioTrack {
  /** Such as `en` or `pt-BR`. */
  language: string
  /** Whether it is the sound of the video itself. */
  original: boolean
  described: boolean
  /** Whether YouTube dubbed it by itself. */
  automatic: boolean
  state: 'published' | 'draft' | 'processing' | 'failed' | 'refused'
  /** Why it is `failed` or `refused`, as YouTube calls it, such as `track length mismatch`. */
  why: string | null
  updated: string | null
}

/** Null: YouTube doesn’t say it. */
export interface ChannelStatus {
  copyright: {
    strikes: number | null
    /** With how many strikes YouTube closes a channel. */
    closedAt: number | null
    /** The videos that were taken down for it. */
    takenDown: { id: string; title: string }[]
  }
  /** What goes against the Community Guidelines. */
  guidelines: {
    strikes: number | null
    /** What the channel can’t do for it now, as YouTube calls it, and until when. */
    penalty: string | null
    until: string | null
    /** Whether the user still has to look at one in Studio. */
    unread: boolean
  }
  /** The YouTube Partner Program. It has two steps: `fanFunding`, such as memberships, and `ads`, with a part of what they earn. */
  partner: {
    /** Whether the channel is in it. */
    earns: boolean
    /** As YouTube calls it, such as `inactive pending activity`. */
    state: string | null
    mayApply: { fanFunding: boolean; ads: boolean }
    has: Thresholds
    /** What a step takes: the `subscribers`, the `uploads`, and either the `watchHours` or the `shortsViews`. */
    needs: { fanFunding: Thresholds | null; ads: Thresholds | null }
    /** The day until which these were counted. */
    counted: string | null
    /** The Google account needs it to apply. */
    twoStepVerification: 'done' | 'missing'
  }
  /** Which of its features YouTube lets the channel use. The user unlocks more in Studio, in Settings, Channel, Feature eligibility. */
  unlocked: { standard: boolean; intermediate: boolean; advanced: boolean }
  /** Whether the channel may do what is here with `abTest` and `setAudio`. */
  may: { abTest: boolean; dub: boolean }
}

export interface Thresholds {
  subscribers: number | null
  /** Hours that people watched public videos in the last 365 days, without Shorts. */
  watchHours: number | null
  /** Views of Shorts in the last 90 days. */
  shortsViews: number | null
  /** Public videos of the last 90 days. */
  uploads: number | null
}

export interface Copyright {
  /** The titles of what YouTube found in the video that belongs to others. */
  claims: string[]
  /** Whether people can’t watch it for that: in some countries, or at all. */
  blocked: 'no' | 'partly' | 'yes'
  /** What it earns is for the user, `shared` with the owners, or `lost`. Null: YouTube doesn’t say it, as where a channel earns nothing. */
  earnings: 'kept' | 'shared' | 'lost' | null
  /** Whether the channel has a strike for it. */
  strike: boolean
}

export interface TestedVariant {
  title: string | null
  thumbnail: string | null
  /** Its share of the time that people watched, of 100. */
  watched: number | null
}

export interface AbTest {
  /** `waiting`: it starts once the video is public. */
  state: 'waiting' | 'running' | 'ended'
  variants: TestedVariant[]
  /** The place of the best one in `variants`, from 0. Null: there is none yet, or they do the same. */
  winner: number | null
  /** The place of the one that the video has now. Null: it still shows all of them, or YouTube doesn’t say it. */
  chosen: number | null
}

/** Null: YouTube doesn’t have it. Money is in US dollars, as YouTube estimates it, and null for a channel that earns nothing. */
export interface Numbers {
  views: number | null
  /** Those that went on after the first seconds. */
  engagedViews: number | null
  watchedSeconds: number | null
  /** What the channel gets, of everything that it earns with. */
  revenue: number | null
  /** The `revenue` of 1000 views. */
  rpm: number | null
  /** What advertisers paid. YouTube keeps a part of it. */
  adSpend: number | null
  /** The views with an ad, and what advertisers paid for 1000 of them. */
  adViews: number | null
  playbackCpm: number | null
  /** How often an ad was shown, and what advertisers paid for 1000 times. */
  ads: number | null
  cpm: number | null
  /** Those that came, without those that left. */
  subscribers: number | null
  subscribersGained: number | null
  subscribersLost: number | null
  /** How often its thumbnail was shown, and in how many of 100 times it was chosen. */
  impressions: number | null
  clickRate: number | null
  /** The views that came from a thumbnail, how long they lasted together, and how many seconds each time it was shown brought. */
  impressionViews: number | null
  impressionSeconds: number | null
  secondsPerImpression: number | null
  /** How often its Shorts were shown in their feed, and in how many of 100 times they were watched and not swiped away. */
  shortsShown: number | null
  shortsWatchRate: number | null
  averageSeconds: number | null
  /** How much of a video was seen on average, of 100. */
  averagePercent: number | null
  likes: number | null
  dislikes: number | null
  comments: number | null
  shares: number | null
}

export interface Stats {
  from: string
  to: string
  total: Numbers
  /**
   * `key`: the day, or the first one of the week or month, the id of the video or playlist, the kind as in `kind`, the country in two
   * letters, the name of the city, the code of the language, or else what YouTube calls it, such as `YT_SEARCH` or `NOT_SUBSCRIBED`.
   */
  rows: ({ key: string } & Numbers)[]
}

/** `key`: the words, the site, or the id of the video, channel or playlist. */
export interface SourceDetail extends Numbers {
  key: string
  /** That of the video or channel. Null for all else. */
  title: string | null
}

export interface Realtime {
  /** When each begins, and its views. The last one isn’t over yet. */
  hours: { at: string; views: number }[]
  minutes: { at: string; views: number }[]
  /** With the views of the 48 hours, and those of the 60 minutes among them. */
  videos: { id: string; views: number; lastHour: number }[]
}

/** Null or empty: YouTube has too few viewers to tell. */
export interface Audience {
  from: string
  to: string
  /** How many people, as YouTube estimates it. */
  viewers: number | null
  newViewers: number | null
  returningViewers: number | null
  days: { day: string; newViewers: number | null; returningViewers: number | null }[]
  /** `key`: as YouTube calls it, such as `AGE_25_34`. */
  ages: Share[]
  /** `key`: as YouTube calls it, such as `FEMALE`. */
  genders: Share[]
}

/** How much of all is theirs, of 100. */
export interface Share {
  key: string
  viewsPercent: number | null
  watchedPercent: number | null
}

/** Of the whole channel. */
export interface Habits {
  /**
   * How many viewers are on YouTube in each hour of a week, over the last 28 days, next to the hour with the most, which has 100. `day` and
   * `hour`, from 0 to 23, are in `timeZone`. Null: YouTube has too few viewers to tell.
   */
  online: { timeZone: 'UTC'; hours: { day: Weekday; hour: number; percent: number }[] } | null
  /** Other channels that they watched in the last 28 days. Empty: YouTube has too few viewers to tell. */
  channels: OtherChannel[]
  /** Videos of other channels that they watched in the last 7 days, the most viewers first. Empty as with `channels`. */
  videos: { id: string; url: string; title: string | null; channel: OtherChannel }[]
}

export type Weekday = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday'

/** `title`: null where YouTube doesn’t tell it. */
export interface OtherChannel {
  id: string
  title: string | null
}

/** `usually`: between what and what the videos of the channel are at that age. Null: YouTube doesn’t have it. */
export interface Compared {
  value: number
  usually: { from: number; to: number } | null
}

export interface Comparison {
  /** Its place by views among `videos`, from 1. */
  rank: number | null
  videos: { id: string; rank: number; views: number }[]
  views: Compared | null
  /** In how many of 100 times its thumbnail was chosen. */
  clickRate: Compared | null
  averageSeconds: Compared | null
  watchedSeconds: Compared | null
}

export interface Research {
  videos: ResearchedVideo[]
  next: string | null
}

export interface Searched {
  /** The words. */
  text: string
  /** How many people look for them. */
  volume: 'low' | 'medium' | 'high' | null
  /** People don’t find enough good videos with them. */
  gap: boolean
  /** The same for Shorts. */
  shortsGap: boolean
}

/** A video of another channel, with its numbers as YouTube rounds them. */
export interface ResearchedVideo {
  id: string
  url: string
  title: string
  channel: string
  subscribers: number | null
  views: number | null
  /** As YouTube writes it: `2 months ago`. */
  published: string
  /** How many times as many views it has as is usual for its channel, and 100 for all above. Null: not notably more. */
  timesUsual: number | null
  /** Null for a Short. */
  seconds: number | null
  short: boolean
}

export interface HiddenUser {
  /** The id of their channel, `UC…`. */
  id: string
  name: string
  /** `@ben` */
  handle: string | null
}

export interface Comment {
  id: string
  author: string
  text: string
  /** As YouTube writes it: `2 days ago`. */
  published: string
  byChannel: boolean
  /** The id of the video that it is on. */
  video: string
  likes: number | null
  replies: number
  /** Whether the channel gave it a heart. */
  hearted: boolean
}

export interface PinnedComment {
  id: string
  author: string
  text: string
  byChannel: boolean
}

export interface PostedComment {
  id: string
  url: string
}

export interface Playlist {
  id: string
  url: string
  title: string
  description: string
  visibility: Visibility
  videos: number | null
}

export interface PlaylistVideo {
  id: string
  url: string
  /** Null: YouTube doesn’t tell, as of a video of someone else that is gone. */
  title: string | null
  visibility: Visibility | null
  seconds: number | null
}
