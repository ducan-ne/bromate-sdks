// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Client } from '../client.ts'
import { functionsOf, type SiteOptions } from '../sites.ts'
import type * as Types from './sites/index.ts'

/** The sites with their functions. */
export class SiteFunctions {
  /**
   * Amazon. amazon.com, not the shops of other countries. A product is given by its ASIN, such as
   * `B0C69HB8PM`, or its address. Prices are in the currency that the browser is set to there. All but
   * `me`, `orders` and `order` works without signing in. Nothing here buys anything.
   */
  readonly amazon: Types.amazon.Amazon
  /**
   * Facebook. People, pages and groups are given by their address, by the end of it (`nasa`), or by their
   * `id`. A post is given by its `id` or its address, a comment by its `id`.
   */
  readonly facebook: Types.facebook.Facebook & Types.facebook.FacebookOwn & Types.facebook.FacebookGroups
  /**
   * GitHub. A repository is given as `owner/name` or by its address, and an issue or a pull request as
   * `owner/name#12` or by its address. Texts are Markdown. A list has one page: `page` takes `next` of
   * the answer before, along with the same options. When `next` is null, there are no more.
   */
  readonly github: Types.github.GitHub
  /**
   * Gmail. `account` is always the number that the account has in Gmail's address, as in /mail/u/1, and 0
   * unless given.
   */
  readonly gmail: Types.gmail.Gmail
  /**
   * Google Ads. Google Ads: what campaigns cost and bring, and changes to them. `customer` is the `id` of
   * one of `customers()`. Money is in the currency of the customer. `account` is always the number that
   * the Google account has in Google's addresses, as in /u/1, and 0 unless given.
   */
  readonly googleads: Types.googleads.GoogleAds
  /**
   * Google Analytics. Google Analytics 4: who comes to sites and apps, and what they do there. `property`
   * is the `id` of one of `properties()`. `account` is always the number that the Google account has in
   * Google's addresses, as in /u/1, and 0 unless given.
   */
  readonly analytics: Types.analytics.Analytics
  /**
   * Google Calendar. Times are texts such as `2026-03-10T15:00`, which is meant in the time zone of the
   * calendar, or `2026-03-10T15:00+01:00`, or a `Date`. A date alone, `2026-03-10`, is the whole day: as
   * an `end` or `to`, it is the last day, and still belongs to it. Events are found by their `id`, or by
   * their address in Google Calendar.
   */
  readonly calendar: Types.calendar.Calendar
  /**
   * Google Docs. A document is given by its address or its id. An address keeps the account that is in
   * it, as in `/document/u/1/d/…`: an id is read as the first account of the browser.
   */
  readonly docs: Types.docs.Docs
  /**
   * Google Drive. A file or folder is given by its id or its address. `root` is “My Drive”, and a shared
   * drive is a folder like others. `account` is the number that the account has in `accounts`. Unless
   * given, it is the one in the address, as in /drive/u/1/folders/…, and else 0. Whoever has a shared
   * folder has what is in it: so what puts something there, or takes it out, sends.
   */
  readonly drive: Types.drive.Drive
  /**
   * Google Flow. Google Flow makes videos and images. A project is given by its address or `id`, and a
   * medium, which is one video or image, by its `id`. Making something spends credits of the user:
   * `models()` says how many.
   */
  readonly flow: Types.flow.Flow
  /**
   * Google Gemini. Google Gemini answers prompts with text, and can read images, audio, video and
   * documents from the session.
   */
  readonly gemini: Types.gemini.Gemini
  /**
   * Google Maps. All but the user’s lists and own reviews also works without an account. A place is found
   * by its `id`, or by its address in Google Maps. Answers are in English unless `language` says
   * otherwise: only what Google itself writes, such as categories and steps, while names and reviews stay
   * as people wrote them.
   */
  readonly maps: Types.maps.Maps
  /**
   * Google Search Console. Google Search Console: how sites do in Google's search. `property` is one of
   * `properties()`, such as `sc-domain:example.com` or `https://example.com/`. `account` is always the
   * number that the account has in Google's addresses, as in /u/1, and 0 unless given.
   */
  readonly searchconsole: Types.searchconsole.SearchConsole
  /**
   * Google Sheets. A spreadsheet is given by its address or its id. An address keeps the account that is
   * in it, as in `/spreadsheets/u/1/d/…`: an id is read as the first account of the browser. `sheet` is
   * one of its tabs, by its name as a text or by its gid as a number. Without it, it is the one in the
   * address, and else the first.
   */
  readonly sheets: Types.sheets.Sheets
  /**
   * Instagram. Someone is given by their name, with or without `@`, or by the address of their profile. A
   * post is given by its address or its `id`, and reels are posts too. A comment is given by its address.
   */
  readonly instagram: Types.instagram.Instagram
  /**
   * LinkedIn. People and companies are given by their address or by the end of it: `ana-li` of
   * /in/ana-li, `trustly` of /company/trustly. LinkedIn is asked once a second at most, so take what one
   * answer has before asking for the next.
   */
  readonly linkedin: Types.linkedin.LinkedIn & Types.linkedin.More
  /**
   * Meta Business Suite. Meta Business Suite is where someone looks after the Facebook pages they manage.
   * A page is given by its `id`, and a post by its `id` in `posts()` of that page. What anyone can see of
   * a page is in `facebook`. Times are in ISO 8601.
   */
  readonly facebookbusiness: Types.facebookbusiness.FacebookBusiness
  /**
   * Notion. Pages and databases are given by their address or id. `workspace` is the id or the name of
   * one from `workspaces()`: only needed when there are several, and never for a page, which is found in
   * any of them.
   */
  readonly notion: Types.notion.Notion
  /**
   * Pinterest. A pin is given by its id or its address. A board by its id, its address, or as
   * `username/its-name` from that address. Someone by their username or the address of their page. Ids
   * are texts: they are too long for a number.
   */
  readonly pinterest: Types.pinterest.Pinterest
  /** Reddit. A subreddit is given by its name or its address. */
  readonly reddit: Types.reddit.Reddit & Types.reddit.More
  /**
   * Slack. `workspace` is always its id, domain or name, and the one that the user was in last unless
   * given. A channel is given by its id, or as `#name` when the user is in it. Direct messages are
   * channels too, and go by their id.
   */
  readonly slack: Types.slack.Slack
  /**
   * Threads. Someone is given by their name, with or without `@`, or by the address of their profile. A
   * post is given by its address or its `id`. A reply is a post too, so all that takes a post takes a
   * reply.
   */
  readonly threads: Types.threads.Threads
  /**
   * TikTok. Someone is given by their username, with or without `@`, or by the address of their profile.
   * A video is given by its address or its `id`, and a post of photos is one too.
   */
  readonly tiktok: Types.tiktok.TikTok & Types.tiktok.TikTokStudio
  /**
   * X. Someone is given by their name, with or without `@`, or by the address of their page. A post is
   * given by its id or address.
   */
  readonly x: Types.x.X
  /**
   * YouTube. A video is given by its address or its id. Nothing here needs an account but `feed()` and
   * `history()`. Numbers next to a text, such as `viewCount` next to `views`, are for sorting and
   * computing. They are as exact as the text: `1.2M views` is 1200000. Titles are in English where a
   * channel offers them so.
   */
  readonly youtube: Types.youtube.YouTube & Types.youtube.More
  /**
   * YouTube Studio. The user’s own channel, as YouTube Studio has it. What anyone can see of videos and
   * channels is in `youtube`. A video is given by its address or its id. Times are in ISO 8601, and days
   * are those of California, as in Studio.
   */
  readonly youtubestudio: Types.youtubestudio.YouTubeStudio
  /**
   * Zalo. The chats of the user's own Zalo account, as far as this browser has them. `chat` is always its
   * `id`, that of a person or of a group. The first call takes up to half a minute, as Zalo opens in the
   * background.
   */
  readonly zalo: Types.zalo.Zalo

  constructor(client: Client, options?: SiteOptions) {
    this.amazon = functionsOf<Types.amazon.Amazon>(client, options, 'amazon', [
      'me',
      'search',
      'product',
      'offers',
      'bestsellers',
      'orders',
      'order',
      'cart',
      'addToCart',
      'changeQuantity',
      'removeFromCart',
      'list',
    ])
    this.facebook = functionsOf<
      Types.facebook.Facebook & Types.facebook.FacebookOwn & Types.facebook.FacebookGroups
    >(client, options, 'facebook', [
      'me',
      'feed',
      'profile',
      'posts',
      'read',
      'comments',
      'search',
      'groups',
      'groupPosts',
      'notifications',
      'friends',
      'friendRequests',
      'post',
      'edit',
      'delete',
      'comment',
      'deleteComment',
      'react',
      'unreact',
      'save',
      'unsave',
      'myPosts',
      'archivePost',
      'restorePost',
      'setAudience',
      'pinPost',
      'activity',
      'undoActivity',
      'answerFriendRequest',
      'addFriend',
      'removeFriend',
      'follow',
      'unfollow',
      'block',
      'unblock',
      'blocked',
      'birthdays',
      'saved',
      'collections',
      'profiles',
      'markNotificationsRead',
      'group',
      'groupMembers',
      'searchGroup',
      'joinGroup',
      'leaveGroup',
      'setGroupNotifications',
      'myGroupPosts',
      'managedGroups',
      'waitingPosts',
      'decidePost',
      'waitingMembers',
      'decideMember',
      'removeMember',
      'unbanMember',
      'announcePost',
      'allowComments',
    ])
    this.github = functionsOf<Types.github.GitHub>(client, options, 'github', [
      'me',
      'notifications',
      'repos',
      'repo',
      'files',
      'read',
      'download',
      'commits',
      'searchRepos',
      'searchIssues',
      'searchPulls',
      'searchCode',
      'searchUsers',
      'issues',
      'myIssues',
      'pulls',
      'myPulls',
      'issue',
      'pull',
      'diff',
      'runs',
      'labels',
      'createIssue',
      'comment',
      'editComment',
      'deleteComment',
      'edit',
      'close',
      'reopen',
    ])
    this.gmail = functionsOf<Types.gmail.Gmail>(client, options, 'gmail', [
      'accounts',
      'list',
      'search',
      'read',
      'download',
      'open',
      'compose',
      'reply',
      'send',
      'sendReply',
    ])
    this.googleads = functionsOf<Types.googleads.GoogleAds>(client, options, 'googleads', [
      'accounts',
      'customers',
      'campaigns',
      'adGroups',
      'ads',
      'keywords',
      'searchTerms',
      'negativeKeywords',
      'daily',
      'pause',
      'enable',
      'setBudget',
      'addKeywords',
      'addNegativeKeywords',
      'removeKeywords',
    ])
    this.analytics = functionsOf<Types.analytics.Analytics>(client, options, 'analytics', [
      'accounts',
      'properties',
      'report',
    ])
    this.calendar = functionsOf<Types.calendar.Calendar>(client, options, 'calendar', [
      'accounts',
      'calendars',
      'events',
      'event',
      'busy',
      'create',
      'change',
      'delete',
      'respond',
    ])
    this.docs = functionsOf<Types.docs.Docs>(client, options, 'docs', [
      'read',
      'export',
      'open',
      'edit',
      'insert',
      'comment',
    ])
    this.drive = functionsOf<Types.drive.Drive>(client, options, 'drive', [
      'accounts',
      'list',
      'search',
      'file',
      'download',
      'upload',
      'createFolder',
      'rename',
      'move',
      'copy',
      'star',
      'unstar',
      'trash',
      'restore',
      'share',
      'shareWithLink',
      'unshare',
    ])
    this.flow = functionsOf<Types.flow.Flow>(client, options, 'flow', [
      'credits',
      'models',
      'projects',
      'media',
      'read',
      'download',
      'createProject',
      'createVideo',
      'createImage',
      'uploadVideo',
      'editVideo',
      'extendVideo',
      'upscale',
      'trash',
    ])
    this.gemini = functionsOf<Types.gemini.Gemini>(client, options, 'gemini', [
      'accounts',
      'models',
      'usage',
      'ask',
    ])
    this.maps = functionsOf<Types.maps.Maps>(client, options, 'maps', [
      'search',
      'place',
      'reviews',
      'photos',
      'download',
      'suggest',
      'address',
      'directions',
      'distances',
      'lists',
      'list',
      'createList',
      'deleteList',
      'save',
      'remove',
      'myReviews',
    ])
    this.searchconsole = functionsOf<Types.searchconsole.SearchConsole>(client, options, 'searchconsole', [
      'accounts',
      'properties',
      'performance',
      'indexing',
      'pages',
      'sitemaps',
      'inspect',
    ])
    this.sheets = functionsOf<Types.sheets.Sheets>(client, options, 'sheets', [
      'sheets',
      'read',
      'cells',
      'export',
      'open',
      'write',
    ])
    this.instagram = functionsOf<Types.instagram.Instagram>(client, options, 'instagram', [
      'me',
      'feed',
      'profile',
      'posts',
      'read',
      'comments',
      'search',
      'searchUsers',
      'explore',
      'saved',
      'stories',
      'followers',
      'following',
      'notifications',
      'messages',
      'conversation',
      'download',
      'post',
      'story',
      'delete',
      'comment',
      'deleteComment',
      'like',
      'unlike',
      'save',
      'unsave',
      'follow',
      'unfollow',
      'message',
    ])
    this.linkedin = functionsOf<Types.linkedin.LinkedIn & Types.linkedin.More>(client, options, 'linkedin', [
      'me',
      'profile',
      'searchPeople',
      'searchCompanies',
      'company',
      'job',
      'posts',
      'messages',
      'conversation',
      'invitations',
      'message',
      'invite',
      'accept',
      'ignore',
      'withdraw',
      'connections',
      'searchJobs',
      'sentInvitations',
    ])
    this.facebookbusiness = functionsOf<Types.facebookbusiness.FacebookBusiness>(
      client,
      options,
      'facebookbusiness',
      [
        'pages',
        'posts',
        'stats',
        'audience',
        'benchmark',
        'status',
        'postStats',
        'earnings',
        'playlists',
        'comments',
        'questions',
        'comment',
        'deleteComment',
        'checkCopyright',
        'post',
        'edit',
        'editVideo',
        'subtitles',
        'setSubtitles',
        'deleteSubtitles',
        'publish',
        'schedule',
        'unschedule',
        'delete',
        'abTests',
        'abTest',
        'deleteAbTest',
      ],
    )
    this.notion = functionsOf<Types.notion.Notion>(client, options, 'notion', [
      'workspaces',
      'search',
      'read',
      'query',
      'children',
      'open',
    ])
    this.pinterest = functionsOf<Types.pinterest.Pinterest>(client, options, 'pinterest', [
      'me',
      'feed',
      'searchPins',
      'searchBoards',
      'searchUsers',
      'user',
      'boards',
      'pins',
      'boardPins',
      'boardSections',
      'read',
      'comments',
      'related',
      'notifications',
      'download',
      'post',
      'edit',
      'delete',
      'save',
      'createBoard',
      'editBoard',
      'deleteBoard',
      'createSection',
      'deleteSection',
      'comment',
      'deleteComment',
      'follow',
      'unfollow',
    ])
    this.reddit = functionsOf<Types.reddit.Reddit & Types.reddit.More>(client, options, 'reddit', [
      'search',
      'subscribed',
      'join',
      'leave',
      'save',
      'unsave',
      'post',
      'comment',
      'vote',
      'delete',
      'home',
      'read',
      'saved',
      'subredditInfo',
      'subreddit',
      'userComments',
      'userPosts',
      'user',
      'whoami',
    ])
    this.slack = functionsOf<Types.slack.Slack>(client, options, 'slack', [
      'workspaces',
      'channels',
      'unread',
      'messages',
      'thread',
      'search',
      'users',
      'user',
      'download',
      'open',
      'send',
      'edit',
      'delete',
      'react',
      'unreact',
    ])
    this.threads = functionsOf<Types.threads.Threads>(client, options, 'threads', [
      'me',
      'feed',
      'profile',
      'posts',
      'read',
      'replies',
      'search',
      'searchUsers',
      'notifications',
      'saved',
      'post',
      'delete',
      'like',
      'unlike',
      'repost',
      'unrepost',
      'save',
      'unsave',
      'follow',
      'unfollow',
    ])
    this.tiktok = functionsOf<Types.tiktok.TikTok & Types.tiktok.TikTokStudio>(client, options, 'tiktok', [
      'me',
      'profile',
      'videos',
      'read',
      'comments',
      'search',
      'searchUsers',
      'explore',
      'following',
      'followers',
      'liked',
      'saved',
      'notifications',
      'download',
      'save',
      'unsave',
      'like',
      'unlike',
      'comment',
      'deleteComment',
      'likeComment',
      'unlikeComment',
      'follow',
      'unfollow',
      'myVideos',
      'videoStats',
      'videoViewers',
      'retention',
      'stats',
      'topVideos',
      'searchTerms',
      'myViewers',
      'myFollowers',
      'earnings',
      'commentsOnMine',
      'post',
      'edit',
      'changeVisibility',
      'pin',
      'unpin',
      'delete',
      'checkSound',
      'drafts',
      'deleteDraft',
      'playlists',
      'createPlaylist',
      'addToPlaylist',
      'removeFromPlaylist',
      'trendingTopics',
      'trendingVideos',
      'trendingCreators',
      'trendingSounds',
      'freeSounds',
    ])
    this.x = functionsOf<Types.x.X>(client, options, 'x', [
      'me',
      'user',
      'timeline',
      'posts',
      'search',
      'read',
      'article',
      'bookmarks',
      'bookmarkFolders',
      'likes',
      'followers',
      'following',
      'lists',
      'listPosts',
      'listMembers',
      'notifications',
      'compose',
      'post',
      'delete',
      'like',
      'unlike',
      'repost',
      'unrepost',
      'bookmark',
      'unbookmark',
      'follow',
      'unfollow',
    ])
    this.youtube = functionsOf<Types.youtube.YouTube & Types.youtube.More>(client, options, 'youtube', [
      'search',
      'searchShorts',
      'searchChannels',
      'searchPlaylists',
      'suggest',
      'video',
      'related',
      'transcript',
      'comments',
      'channel',
      'about',
      'channelVideos',
      'channelPlaylists',
      'channelPosts',
      'charts',
      'gaming',
      'feed',
      'history',
      'playlist',
    ])
    this.youtubestudio = functionsOf<Types.youtubestudio.YouTubeStudio>(client, options, 'youtubestudio', [
      'accounts',
      'channels',
      'channel',
      'status',
      'videos',
      'read',
      'stats',
      'retention',
      'sourceDetails',
      'realtime',
      'audience',
      'habits',
      'compare',
      'research',
      'searches',
      'comments',
      'pinnedComment',
      'replies',
      'approveComment',
      'likeComment',
      'hideUser',
      'hiddenUsers',
      'unhideUser',
      'comment',
      'heart',
      'pin',
      'deleteComment',
      'playlists',
      'createPlaylist',
      'addToPlaylist',
      'playlistVideos',
      'removeFromPlaylist',
      'moveInPlaylist',
      'updatePlaylist',
      'deletePlaylist',
      'upload',
      'update',
      'unschedule',
      'checks',
      'abTest',
      'chooseVariant',
      'deleteAbTest',
      'endScreen',
      'setEndScreen',
      'cards',
      'setCards',
      'subtitles',
      'setSubtitles',
      'downloadSubtitles',
      'deleteSubtitles',
      'audioTracks',
      'setAudio',
      'publishAudio',
      'deleteAudio',
      'translations',
      'translate',
      'deleteTranslation',
      'posts',
      'createPost',
      'deletePost',
      'settings',
      'updateSettings',
      'planLiveStream',
      'liveStreams',
      'delete',
    ])
    this.zalo = functionsOf<Types.zalo.Zalo>(client, options, 'zalo', [
      'me',
      'chats',
      'messages',
      'friends',
      'members',
      'download',
      'send',
      'sendFile',
      'unsend',
    ])
  }
}
