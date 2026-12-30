// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * A video is given by its address or its id. Nothing here needs an account but `feed()` and `history()`.
 *
 * Numbers next to a text, such as `viewCount` next to `views`, are for sorting and computing. They are as exact as the text: `1.2M views`
 * is 1200000. Titles are in English where a channel offers them so.
 */
export interface YouTube {
  /** Videos, the best match first. 200 at most. */
  search(query: string, options?: VideoSearch): Promise<Video[]>
  /**
   * Shorts, the best match first. 200 at most. YouTube doesn’t say there who made them: `video()` does. It often finds none with
   * `order` or `uploaded` although there are some.
   */
  searchShorts(query: string, options?: ShortsSearch): Promise<ListedVideo[]>
  /** Channels, the best match first. 200 at most. */
  searchChannels(query: string, options?: Search): Promise<FoundChannel[]>
  /** Playlists, the best match first. 200 at most. `playlist()` reads one. */
  searchPlaylists(query: string, options?: Search): Promise<Playlist[]>
  /**
   * What YouTube’s search box suggests for the beginning of a query, for ideas what people look for. YouTube doesn’t say how often they
   * do. In a browser that is signed in, what the user looked for before may play a part.
   */
  suggest(query: string, options?: SuggestOptions): Promise<string[]>
  /** What is known of a video. */
  video(video: string): Promise<VideoDetails>
  /** Videos that YouTube shows next to a video to someone who isn’t signed in. */
  related(video: string, options?: Paging & Region): Promise<{ videos: Video[]; next: string | null }>
  /**
   * What is said in a video. `language`: one of those it has, such as `en`. Otherwise it is the first, and one that people wrote
   * before one that YouTube made. `times`: each line begins with when it is said, as in `[01:15] …`.
   */
  transcript(video: string, options?: { language?: string; times?: boolean }): Promise<Transcript>
  /**
   * Comments, the top ones first, and 100 at most. `after`: `next` of the answer before, or `repliesAfter` of a comment for its
   * replies. YouTube gives 20 at once, and `next` comes after all of them: a `limit` such as 40 leaves none out.
   */
  comments(
    video: string,
    options?: { limit?: number; order?: 'top' | 'newest'; after?: string },
  ): Promise<Comments>
  /** A channel, by its `@handle`, address or id, with its 30 latest videos. */
  channel(channel: string): Promise<Channel>
  /** What a channel says about itself, with all its views and since when it is there. */
  about(channel: string): Promise<ChannelAbout>
  /** Videos of a channel, or its Shorts or live streams. `[]` when it has none of that kind. */
  channelVideos(channel: string, options?: ChannelVideosOptions): Promise<ListedVideos>
  /** Playlists of a channel, also its shows and podcasts. `playlist()` reads one. */
  channelPlaylists(
    channel: string,
    options?: Paging,
  ): Promise<{ playlists: ListedPlaylist[]; next: string | null }>
  /** What a channel posted besides videos: texts, pictures and polls. */
  channelPosts(channel: string, options?: Paging): Promise<{ posts: Post[]; next: string | null }>
  /**
   * YouTube’s charts of today, in the country where the browser is: no other can be chosen. Give an `id` to `playlist()` for the videos
   * in it, the first one on top. For what is popular on a topic, use `search()` with `uploaded: 'week'` and `order: 'views'`.
   */
  charts(): Promise<Chart[]>
  /** Games that most people watch live now in the world, and videos on games that are trending in a country. */
  gaming(options?: Region): Promise<Gaming>
}

export interface Region {
  /** Two letters, such as `VN`: for whom YouTube chooses. `US` unless given. */
  country?: string
}

export interface Paging {
  /** How many at least, up to 200, and 30 unless given. The last ones come with all that YouTube gave at once, so there can be more. */
  limit?: number
  /** `next` of the answer before. */
  after?: string
}

export interface Search extends Region {
  /** 20 unless given. */
  limit?: number
}

export interface ShortsSearch extends Search {
  /** `views`: the most popular first, among those that match well. YouTube no longer sorts by date. */
  order?: 'relevance' | 'views'
  /** Since when: `week` is this week. */
  uploaded?: 'today' | 'week' | 'month' | 'year'
}

export interface VideoSearch extends ShortsSearch {
  /** `short` is under 3 minutes, `medium` 3 to 20, and `long` over 20. */
  length?: 'short' | 'medium' | 'long'
}

export interface SuggestOptions extends Region {
  /** Of the person who types, such as `vi` or `pt-BR`. `en` unless given. It changes more than the country does. */
  language?: string
}

export interface ChannelVideosOptions extends Paging {
  /** `videos` unless given. */
  kind?: 'videos' | 'shorts' | 'live'
  /** `latest` unless given. */
  order?: 'latest' | 'popular' | 'oldest'
}

/** What a list says of a video. */
export interface ListedVideo {
  id: string
  url: string
  title: string
  /** As YouTube writes it: `12:34`. A live one has none, and most Shorts have none in lists. */
  length: string | null
  seconds: number | null
  /** Of one that is live: how many are watching. */
  views: string | null
  viewCount: number | null
  /** As YouTube writes it, such as `2 months ago`. */
  published: string | null
  /** Reckoned from `published`, and as rough: a year ago is 365.25. */
  daysAgo: number | null
}

export interface ListedVideos {
  videos: ListedVideo[]
  next: string | null
}

export interface Video extends ListedVideo {
  channel: string
  /** `null` when YouTube names several channels, or none. */
  channelId: string | null
}

export interface ListedPlaylist {
  id: string
  url: string
  title: string
  videoCount: number | null
}

export interface Playlist extends ListedPlaylist {
  channel: string | null
  channelId: string | null
}

export interface Channel {
  id: string
  url: string
  name: string
  description: string
  subscribers: string | null
  subscriberCount: number | null
  videos: Video[]
}

export interface FoundChannel {
  id: string
  url: string
  name: string
  handle: string | null
  /** Its beginning. */
  description: string
  subscribers: string | null
  subscriberCount: number | null
}

export interface ChannelAbout {
  id: string
  url: string
  name: string
  handle: string | null
  description: string
  /** Its name in English. */
  country: string | null
  /** A day: `2014-12-08`. */
  joined: string | null
  subscribers: string | null
  subscriberCount: number | null
  /** Of all its videos, exactly. */
  views: number | null
  videoCount: number | null
  links: { title: string; url: string }[]
  /** Keywords that the channel gave itself. */
  tags: string[]
}

export interface Post {
  id: string
  url: string
  text: string
  published: string
  daysAgo: number | null
  likes: string | null
  likeCount: number | null
  commentCount: number | null
  /** The address of a video in it. */
  video: string | null
  /** Addresses of its pictures. */
  images: string[]
  /** YouTube only shows how people voted to those who did. */
  poll: { choices: string[]; votes: string | null; voteCount: number | null } | null
}

export interface Chart {
  /** Of the playlist with its videos. */
  id: string
  url: string
  title: string
  /** `hype`: videos of smaller channels that viewers gave points to, by topic. `music`: what is played most. */
  kind: 'hype' | 'music'
}

export interface Gaming {
  /** `id` is its channel. */
  games: { id: string; name: string; watching: string | null; watchingCount: number | null }[]
  videos: Video[]
}

export interface VideoDetails {
  id: string
  url: string
  title: string
  channel: string
  channelId: string | null
  subscribers: string | null
  subscriberCount: number | null
  description: string
  seconds: number
  views: number
  /** `null` when the channel hides them. */
  likes: number | null
  /** Rounded from 1,000 on. `null` when comments are turned off. */
  commentCount: number | null
  published: string | null
  thumbnail: string | null
  live: boolean
  short: boolean
  category: string | null
  /** Keywords that the channel gave it. Viewers don’t see them. */
  tags: string[]
  /** Where each begins. YouTube makes them itself for some videos. */
  chapters: { seconds: number; title: string }[]
  /** How often each part is watched again, from 0 to 1 for the most replayed. The parts are equally long, and usually 100. */
  replayed: number[] | null
}

export interface Transcript {
  /** The one that this is in. */
  language: string
  languages: { language: string; name: string; automatic: boolean }[]
  text: string
}

export interface Comments {
  comments: Comment[]
  next: string | null
}

export interface Comment {
  id: string
  url: string
  author: string
  authorId: string | null
  /** Whether the channel of the video wrote it. */
  byChannel: boolean
  text: string
  published: string
  daysAgo: number | null
  likes: string
  likeCount: number
  replies: string
  replyCount: number
  /** For `after`, to read its replies. */
  repliesAfter: string | null
}

export interface More {
  /** Get YouTube homepage recommended videos */
  feed(options?: {
    /** Max videos to return (default 20, max 100) */
    limit?: number
  }): Promise<
    Array<{
      rank: unknown
      title: unknown
      channel: unknown
      channel_avatar: unknown
      video_id: unknown
      views: unknown
      duration: unknown
      published: unknown
      url: unknown
    }>
  >

  /** Get YouTube watch history */
  history(options?: {
    /** Max videos to return (default 30, max 200) */
    limit?: number
  }): Promise<
    Array<{
      rank: unknown
      title: unknown
      channel: unknown
      views: unknown
      duration: unknown
      url: unknown
    }>
  >

  /** Get YouTube playlist info and video list */
  playlist(
    /** Playlist URL or playlist ID (PLxxxxxx) */
    id: string,
    options?: {
      /** Max videos to return (default 50, max 200) */
      limit?: number
    },
  ): Promise<
    Array<{
      rank: unknown
      title: unknown
      channel: unknown
      duration: unknown
      views: unknown
      published: unknown
      url: unknown
    }>
  >
}
