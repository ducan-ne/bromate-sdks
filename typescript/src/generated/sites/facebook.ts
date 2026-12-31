// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * People, pages and groups are given by their address, by the end of it (`nasa`), or by their `id`. A post is given by its `id` or its address,
 * a comment by its `id`.
 */
export interface Facebook {
  /** Who the browser is signed in as. */
  me(): Promise<Me>
  /** The home page: what Facebook chose for the user, without ads. */
  feed(options?: Paging): Promise<Posts>
  /** A person or a page. */
  profile(who: string): Promise<Profile>
  /** What a person or a page posted, the latest first, without what they pinned. */
  posts(who: string, options?: Paging): Promise<Posts>
  /** One post. */
  read(post: string): Promise<Post>
  /**
   * The comments on a post, those that Facebook takes for the most relevant first, or the `newest`. `answersTo`: the `id` of a comment, for the
   * answers to it.
   */
  comments(post: string, options?: Paging & { newest?: boolean; answersTo?: string }): Promise<Comments>
  /** What Facebook's search finds: posts, unless `type` says something else. */
  search(query: string, options?: Paging & { type?: 'posts' | 'people' | 'pages' | 'groups' }): Promise<Found>
  /** The groups that the user is in. */
  groups(options?: Paging): Promise<Groups>
  /** What is posted in a group, the latest first. */
  groupPosts(group: string, options?: Paging): Promise<Posts>
  /** What Facebook tells the user about, in its own order. They stay as they are, read or not. */
  notifications(options?: Paging): Promise<Notifications>
  /** The user's friends. `name`: only those whose name has this in it. */
  friends(options?: Paging & { name?: string }): Promise<Friends>
  /** Who asked the user to be friends, and waits for an answer. `sent`: whom the user asked instead. */
  friendRequests(options?: Paging & { sent?: boolean }): Promise<Friends>
  /**
   * Sends: posts on the user's timeline, or in a `group`, there also `as` a page of theirs, by its `id` in `profiles()`. Only sends when others get to see it, so not with the audience `me`. Without an
   * `audience` it is the one that Facebook's own composer has for the user. One of these can go with it: `photos`, paths of files in the
   * session, 15 MB each at most. `video`, the path of one of any size. `link`, an address that is shown below the text: with that of a post, it
   * shares the post.
   */
  post(
    text: string,
    options?: {
      audience?: Audience
      group?: string
      as?: string
      photos?: string[]
      video?: string
      link?: string
    },
  ): Promise<Posted>
  /** Sends: gives a post of the user another text. Only sends when others can see the post. `as`: the page that posted it in a group. */
  edit(post: string, text: string, options?: { as?: string }): Promise<void>
  /**
   * Sends: moves a post of the user to the trash, where Facebook keeps it for 30 days. Only sends when others can see the post. `forGood`: deletes it
   * from there as well. `as`: the page that posted it in a group. What is in a group is gone for good at once, also a post of someone else in one that the user manages.
   */
  delete(post: string, options?: { forGood?: boolean; as?: string }): Promise<void>
  /** Sends: comments on a post. `replyTo`: the `id` of the comment that it answers. `photo`: the path of a file in the session. */
  comment(post: string, text: string, options?: { replyTo?: string; photo?: string }): Promise<PostedComment>
  /** Sends: deletes a comment of the user for good. By its `id`. */
  deleteComment(comment: string): Promise<void>
  /** Sends: likes a post or a comment, or reacts to it in another way. It takes the place of the reaction before. */
  react(to: string, reaction?: 'like' | 'love' | 'care' | 'haha' | 'wow' | 'sad' | 'angry'): Promise<void>
  /** Sends: takes the user's reaction to a post or a comment back. */
  unreact(to: string): Promise<void>
  /** Changes: puts a post into “Saved”, which only the user sees. */
  save(post: string): Promise<void>
  /** Changes: takes a post out of “Saved”. */
  unsave(post: string): Promise<void>
}

export interface Paging {
  /** About how many, 50 at most, and 10 unless given. Facebook answers with a few more or less. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export interface Me {
  id: string
  name: string
  url: string
  picture: string | null
}

/** A person, a page or a group. */
export interface Who {
  id: string
  name: string
  url: string
}

export interface Profile extends Who {
  picture: string | null
  cover: string | null
  bio: string | null
  /** What stands below the name, in the language of the user: how many follow them, or are friends with them. */
  counts: string[]
  /** What they say about themselves: where they work, live and come from, or what kind of page it is. */
  about: string[]
  /** Facebook checked who it is. */
  verified: boolean
  /** Of the user. */
  friend: boolean
  /** The user follows them. Null: they can't. */
  following: boolean | null
}

export type Audience = 'me' | 'friends' | 'public'

export interface Post {
  /** What the other functions take. */
  id: string
  url: string
  text: string
  author: Who | null
  date: string | null
  /**
   * `me`, `friends` or `public`, or what else Facebook calls it, such as `custom`. `trashed`: the user deleted it, and only they still see it.
   * Null: it doesn't say.
   */
  audience: string | null
  group: Who | null
  reactions: number | null
  comments: number | null
  shares: number | null
  /** The user's own. */
  reaction: 'like' | 'love' | 'care' | 'haha' | 'wow' | 'sad' | 'angry' | null
  media: Media[]
  /** What is shown below the text. */
  link: { url: string; title: string } | null
  /** The post that this one shares. */
  shared: Post | null
}

export interface Media {
  type: 'photo' | 'video'
  url: string
  /** The address of the picture, or of one of the video. It lasts for some days. */
  picture: string | null
  /** What is in it, often in words of Facebook's own. */
  description: string | null
}

export interface Posts {
  posts: Post[]
  /** What `after` takes for those after these. Null: there are no more. */
  next: string | null
}

export interface Comment {
  /** What the other functions take. */
  id: string
  url: string | null
  text: string
  author: Who | null
  date: string | null
  /** The address of a picture that is in it. */
  picture: string | null
  reactions: number | null
  /** How many answers there are to it. */
  answers: number | null
}

export interface Comments {
  comments: Comment[]
  next: string | null
}

/** What wasn't looked for is empty. */
export interface Found {
  posts: Post[]
  profiles: FoundProfile[]
  next: string | null
}

export interface FoundProfile extends Who {
  picture: string | null
  verified: boolean
  /** What Facebook shows below the name, such as how many follow them. */
  about: string
}

export interface Groups {
  groups: (Who & { picture: string | null; visited: string | null })[]
  next: string | null
}

export interface Notifications {
  notifications: {
    id: string
    text: string
    date: string | null
    url: string | null
    /** The user looked at it already. */
    read: boolean
  }[]
  next: string | null
}

export interface Friends {
  people: (Who & {
    picture: string | null
    /** What Facebook shows below the name, such as how many friends they share with the user. */
    about: string
  })[]
  next: string | null
}

export interface Posted {
  id: string
  /** Null: Facebook posts it later, once its photos are ready. */
  url: string | null
  /**
   * It waits until a manager of the group lets it in. `myGroupPosts()` says how that goes. Null: Facebook doesn't say it yet.
   */
  waiting: boolean | null
}

export interface PostedComment {
  id: string
  url: string | null
}

/**
 * What the user has on Facebook, to look after it: their posts, what they left elsewhere, their friends and what they saved. Facebook stops who
 * changes much at once. So change one thing after the other with some seconds between them, and no more than some dozens in an hour.
 */
export interface FacebookOwn {
  /**
   * The user's own posts, the latest first. `in`: those in their archive, or in the trash, which Facebook empties after 30 days. `year`, with or
   * without a `month` from 1 to 12: only those of then. `public`: only those that everyone can see.
   */
  myPosts(
    options?: Paging & {
      in?: 'profile' | 'archive' | 'trash'
      year?: number
      month?: number
      public?: boolean
    },
  ): Promise<MyPosts>
  /** Sends: puts a post of the user into their archive, where only they see it. Only sends when others could see it. */
  archivePost(post: string): Promise<void>
  /** Sends: brings a post of the user back from the archive or the trash, to those who could see it before. */
  restorePost(post: string): Promise<void>
  /** Sends: changes who sees a post of the user. Only sends when others see it, before or after. Not for a post in a group. */
  setAudience(post: string, audience: Audience): Promise<void>
  /** Sends: shows a post of the user at the top of their profile. `pinned: false`: no longer. */
  pinPost(post: string, options?: { pinned?: boolean }): Promise<void>
  /**
   * What the user left on Facebook, the latest first: their `comments`, `reactions`, posts and comments in groups (`groupPosts`), posts on
   * `timelines` of others, posts that they are tagged in (`tags`), pages that they like (`likes`), `votes`, `events`, `searches`, and `videos`
   * that they watched.
   */
  activity(kind: ActivityKind, options?: Paging & { year?: number; month?: number }): Promise<Activities>
  /**
   * Sends: takes back one thing that `activity()` found, for good: deletes the comment or the post, takes the reaction, the tag, the like or the
   * vote back. Only sends for what others can see, so not for `searches` and `videos`.
   */
  undoActivity(kind: ActivityKind, id: string): Promise<void>
  /** Sends: says yes to someone who asked the user to be friends, or no. They only hear of a yes. */
  answerFriendRequest(who: string, answer: 'yes' | 'no'): Promise<void>
  /** Sends: asks someone to be friends. */
  addFriend(who: string): Promise<void>
  /** Sends: ends a friendship, or takes back the request of `addFriend`. Facebook doesn't tell them. */
  removeFriend(who: string): Promise<void>
  /** Sends: follows a person or a page. */
  follow(who: string): Promise<void>
  /** Changes: doesn't follow a person or a page anymore. They stay friends, and nobody is told. */
  unfollow(who: string): Promise<void>
  /**
   * Sends: blocks someone. Neither sees anymore what the other has on Facebook, and they can't write to each other. It ends a friendship, which
   * `unblock` doesn't bring back.
   */
  block(who: string): Promise<void>
  /** Sends: lets someone see the user again. By the `id` that `blocked()` has. */
  unblock(id: string): Promise<void>
  /** Whom the user blocked. */
  blocked(options?: Paging): Promise<Friends>
  /** The birthdays of the user's friends in this month and in the two after it, in that order. */
  birthdays(): Promise<Birthday[]>
  /** What the user saved, the latest first. `collection`: only what is in this one, by its `id`. */
  saved(options?: Paging & { collection?: string }): Promise<Saved>
  /** The collections that the user sorts what they saved into. */
  collections(options?: Paging): Promise<Collections>
  /** The pages and other profiles that the user can switch to, in the page. */
  profiles(): Promise<(Who & { picture: string | null })[]>
  /** Changes: marks notifications as read, by the `id` that `facebook.notifications()` has. */
  markNotificationsRead(ids: string[]): Promise<void>
}

export interface MyPosts {
  posts: MyPost[]
  next: string | null
}

/** `facebook.read()` tells more. */
export interface MyPost {
  /** What the other functions take. */
  id: string
  url: string | null
  text: string
  date: string | null
  /** `me`, `friends` or `public`, or what else Facebook calls it, such as `custom`. */
  audience: string | null
  /** When Facebook deletes it, for one in the trash. */
  goneOn: string | null
}

export type ActivityKind =
  | 'comments'
  | 'reactions'
  | 'groupPosts'
  | 'groupReactions'
  | 'timelines'
  | 'tags'
  | 'likes'
  | 'votes'
  | 'events'
  | 'searches'
  | 'videos'

export interface Activities {
  activities: Activity[]
  next: string | null
}

export interface Activity {
  /** What `undoActivity` takes. */
  id: string
  /** What the user did, in their language: `Ana commented on Bo's post.` */
  text: string
  /** What they wrote, or searched for. */
  said: string | null
  url: string | null
  date: string | null
}

export interface Birthday extends Who {
  picture: string | null
  /** Month and day: `12-24`. */
  day: string
  /** Null: they don't say it. */
  year: number | null
}

export interface Saved {
  saved: SavedItem[]
  next: string | null
}

export interface SavedItem {
  /** Such as `post`, `video`, `reel` or `link`. */
  type: string
  title: string
  url: string | null
  /** Whose it is. */
  by: Who | null
  /** The `id` of the post that it is or is in, for `facebook.read()` and `facebook.unsave()`. */
  post: string | null
  picture: string | null
}

export interface Collections {
  collections: { id: string; name: string; audience: string | null }[]
  next: string | null
}

/**
 * Groups, for who is in them and for who manages them. A group is given by its address, by the end of it or by its `id`. What is for managers
 * says so, and `group()` says whether the user is one. `facebook.delete()` also deletes what others posted in a group that the user manages.
 * Facebook stops who decides on many posts or people at once: take some seconds for each.
 */
export interface FacebookGroups {
  /** One group: what it is about, its rules, what it asks who wants to join, and what the user is in it. */
  group(group: string, options?: ActingAs): Promise<Group>
  /** Who is in a group, the newest first. `name`: only those whose name has this in it. `managers`: only its admins and moderators. */
  groupMembers(group: string, options?: Paging & { name?: string; managers?: boolean }): Promise<GroupMembers>
  /** The posts in a group that have something to do with these words. */
  searchGroup(group: string, query: string, options?: Paging): Promise<Posts>
  /**
   * Sends: joins a group, or asks its managers to let the user in. `answers`: one for each of the `questions` of `group()`, in their order. For
   * those with `options` it is one of them, or a list of some. `agree`: the user agrees to the rules of the group.
   */
  joinGroup(
    group: string,
    options?: ActingAs & { answers?: (string | string[])[]; agree?: boolean },
  ): Promise<'member' | 'asked'>
  /** Sends: leaves a group, or takes back that the user asked to join it. Who left a private group has to ask again. */
  leaveGroup(group: string, options?: ActingAs): Promise<void>
  /** Changes: what in a group the user gets notifications of. */
  setGroupNotifications(group: string, about: GroupNotifications): Promise<void>
  /** What the user posted in a group: what is `posted`, what is `waiting` for its managers, and what they `declined` or `removed`. */
  myGroupPosts(
    group: string,
    options?: Paging & ActingAs & { state?: 'posted' | 'waiting' | 'declined' | 'removed' },
  ): Promise<Posts>
  /** For managers: the groups that the user manages. */
  managedGroups(options?: Paging): Promise<{ groups: Who[]; next: string | null }>
  /** For managers: the posts that wait to be let into a group. */
  waitingPosts(group: string, options?: Paging): Promise<Posts>
  /** Sends: for managers: lets a waiting post into its group, or declines it. `note`: why, which its author gets to read. */
  decidePost(post: string, decision: 'approve' | 'decline', options?: { note?: string }): Promise<void>
  /** For managers: who wants to join a group, with their answers to its questions. */
  waitingMembers(group: string, options?: Paging & { name?: string }): Promise<WaitingMembers>
  /** Sends: for managers: lets someone into a group who wants to join it, or declines them. */
  decideMember(group: string, who: string, decision: 'approve' | 'decline'): Promise<void>
  /**
   * Sends: for managers: puts someone out of a group. `ban`: they can't find it or join it again. `deleteAll`: also deletes what they posted and
   * wrote in it, for good.
   */
  removeMember(group: string, who: string, options?: { ban?: boolean; deleteAll?: boolean }): Promise<void>
  /** Sends: for managers: lets someone who was banned from a group find and join it again. */
  unbanMember(group: string, who: string): Promise<void>
  /** Sends: for managers: shows a post at the top of its group, as an announcement. `on: false`: no longer. */
  announcePost(post: string, options?: { on?: boolean }): Promise<void>
  /** Sends: for managers: lets people comment on a post in a group, or with `allowed: false` no longer. The comments that are there stay. */
  allowComments(post: string, options?: { allowed?: boolean }): Promise<void>
}

export interface ActingAs {
  /** The `id` of a page of the user, which `profiles()` has: it is done as this page, and says what is so for it. The user, unless given. */
  as?: string
}

export type GroupNotifications = 'all' | 'highlights' | 'friends' | 'off'

export interface Group extends Who {
  description: string | null
  /** In a `private` one only members see the posts, and who else is in it. */
  privacy: 'public' | 'private' | null
  /** Others can find it. */
  visible: boolean | null
  /** How many, as Facebook writes it: `27 members`. */
  members: string | null
  created: string | null
  /** How many posts there were in the last 30 days. */
  postsInMonth: number | null
  rules: { title: string; text: string }[]
  /** What the user is in it. */
  user: 'member' | 'asked' | 'none'
  /**
   * Facebook lets the user post in it. In some public groups also when they are no member. It doesn't say whether a post would wait for the
   * managers: `post()` does, once it is there. Null: it doesn't say.
   */
  mayPost: boolean | null
  /** The user manages it. */
  manager: boolean
  notifications: GroupNotifications | null
  /** What it asks who wants to join. */
  questions: GroupQuestion[]
  /** Who wants to join has to agree to the rules. */
  mustAgree: boolean
}

export interface GroupQuestion {
  question: string
  /** Empty: it takes a text. */
  options: string[]
  /** It takes more than one of them. */
  several: boolean
}

export interface GroupMembers {
  members: GroupMember[]
  next: string | null
}

export interface GroupMember extends Who {
  picture: string | null
  /** What Facebook shows below the name, such as since when they are in it. */
  about: string
}

export interface WaitingMembers {
  members: WaitingMember[]
  next: string | null
}

export interface WaitingMember extends Who {
  picture: string | null
  /** When they asked. */
  asked: string | null
  /** Since when they are on Facebook. */
  joinedFacebook: string | null
  mutualFriends: number | null
  /** How many groups they are in together with the user. */
  mutualGroups: number | null
  answers: { question: string; answer: string }[]
}
