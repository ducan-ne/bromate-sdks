// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * A repository is given as `owner/name` or by its address, and an issue or a pull request as `owner/name#12` or by its address.
 * Texts are Markdown. A list has one page: `page` takes `next` of the answer before, along with the same options. When `next` is
 * null, there are no more.
 */
export interface GitHub {
  /** Who the browser is signed in as. */
  me(): Promise<{ login: string; url: string }>
  /** The latest of what waits in the user's inbox, one page of it. `all`: also what they read. */
  notifications(options?: { all?: boolean }): Promise<Notification[]>
  /** The user's own repositories and those they work in, or those of an organization, the `owner`. */
  repos(
    options?: Listing & { owner?: string },
  ): Promise<{ repos: Repo[]; total: number; next: number | null }>
  /** What a repository is about. */
  repo(repo: string): Promise<RepoAbout>
  /** What is in a folder, and at the top unless `path` is given. `ref`: a branch, tag or commit, and the default branch unless given. */
  files(repo: string, path?: string, options?: { ref?: string }): Promise<{ files: File[]; total: number }>
  /** The text of a file. */
  read(repo: string, path: string, options?: { ref?: string }): Promise<string>
  /** Saves a file into a file of the session, `to`. */
  download(repo: string, path: string, to: string, options?: { ref?: string }): Promise<void>
  /** The commits of a repository, the latest first. `path`: only those that changed this file or folder. `after`: `next` of the answer before. */
  commits(
    repo: string,
    options?: { path?: string; ref?: string; after?: string },
  ): Promise<{ commits: Commit[]; next: string | null }>
  /** Repositories in all of GitHub. All searches take what its search box takes: `language:go stars:>100`, `repo:cli/cli is:open bug`. */
  searchRepos(query: string, options?: Paging): Promise<{ repos: Repo[]; total: number; next: number | null }>
  /** Issues in all of GitHub. */
  searchIssues(query: string, options?: Paging): Promise<Issues>
  /** Pull requests in all of GitHub. */
  searchPulls(query: string, options?: Paging): Promise<Pulls>
  /** Files in all of GitHub, by what is in them. */
  searchCode(
    query: string,
    options?: Paging,
  ): Promise<{ files: FoundCode[]; total: number; next: number | null }>
  /** People and organizations on GitHub. */
  searchUsers(query: string, options?: Paging): Promise<{ users: User[]; total: number; next: number | null }>
  /** The issues of a repository. `query`: what the search box above them takes, and `is:issue is:open` unless given. */
  issues(repo: string, options?: Listing): Promise<Issues>
  /** The user’s issues in all repositories. `which`: `assigned` unless given. Others are found with `searchIssues('author:@me …')`. */
  myIssues(options?: Paging & { which?: 'assigned' | 'created' | 'mentioned' }): Promise<Issues>
  /** The pull requests of a repository. `query`: as for `issues`, and `is:pr is:open` unless given. */
  pulls(repo: string, options?: Listing): Promise<Pulls>
  /** The user’s pull requests in all repositories, or those that `query` finds. */
  myPulls(options?: Listing): Promise<Pulls>
  /** An issue with its latest comments, from old to new. `after`: `next` of the answer before, which leads to older ones. */
  issue(issue: string, options?: { after?: string }): Promise<Issue>
  /** A pull request with its reviews, checks, files and all that was written about it. `diff` has the changes. */
  pull(pull: string): Promise<Pull>
  /** The changes of a pull request, or of a commit by its address or as `owner/name@sha`. 10 MB at most. */
  diff(pullOrCommit: string): Promise<string>
  /** Runs of GitHub Actions, the latest first. `query`: such as `is:failure branch:main`. */
  runs(repo: string, options?: Listing): Promise<{ runs: Run[]; total: number; next: number | null }>
  /** What issues can be labelled with. GitHub gives the first 30 or so: `total` says how many there are. */
  labels(repo: string): Promise<{ labels: { name: string; description: string | null }[]; total: number }>
  /** Sends: opens an issue, with labels by their names. */
  createIssue(
    repo: string,
    issue: { title: string; body?: string; labels?: string[] },
  ): Promise<{ number: number; url: string }>
  /** Sends: a comment on an issue or a pull request. */
  comment(issueOrPull: string, body: string): Promise<{ url: string }>
  /** Sends: puts another text in place of that of a comment, by its `url`. Not for reviews and comments on the code. */
  editComment(url: string, body: string): Promise<void>
  /** Sends: deletes a comment for good, by its `url`. Who looks after a repository can delete those of others too: look first. */
  deleteComment(url: string): Promise<void>
  /** Sends: another title or text for an issue. What isn't given stays. */
  edit(issue: string, changes: { title?: string; body?: string }): Promise<void>
  /** Sends: closes an issue, as `completed` unless `reason` is given. */
  close(issue: string, options?: { reason?: 'completed' | 'not_planned' }): Promise<void>
  /** Sends: opens a closed issue again. */
  reopen(issue: string): Promise<void>
}

export interface Paging {
  page?: number
}

export interface Listing extends Paging {
  query?: string
}

export interface Notification {
  title: string
  url: string
  repo: string
  /** Why the user got it: `review requested`, `subscribed`, `ci activity`. */
  reason: string
  unread: boolean
  updated: string | null
}

export interface Repo {
  /** `owner/name`. */
  name: string
  url: string
  description: string | null
  private: boolean
  archived: boolean
  language: string | null
  topics: string[]
  stars: number
  updated: string | null
}

export interface RepoAbout {
  name: string
  url: string
  description: string | null
  /** Null: there is nothing in the repository yet. */
  defaultBranch: string | null
  /** How many the default branch has. */
  commits: number | null
  /** Null, also the next ones: GitHub's search doesn't have the repository, such as one that is new. */
  stars: number | null
  language: string | null
  topics: string[] | null
  private: boolean | null
  archived: boolean | null
  updated: string | null
}

export interface File {
  /** From the top of the repository. */
  path: string
  /** `file`, `directory`, or what else GitHub calls it, such as `submodule`. */
  type: string
}

export interface Commit {
  sha: string
  url: string
  /** The first line of the message. `body` has the others. */
  title: string
  body: string | null
  authors: string[]
  committed: string | null
}

export interface FoundCode {
  repo: string
  path: string
  url: string
  language: string | null
  /** Where it was found. `line`: that of the first line of the text. */
  matches: { line: number | null; text: string }[]
}

export interface User {
  login: string
  url: string
  name: string | null
  bio: string | null
  location: string | null
  followers: number
  repos: number
}

export interface ListedIssue {
  repo: string
  number: number
  title: string
  url: string
  state: 'open' | 'closed'
  author: string | null
  labels: string[]
  comments: number
  created: string | null
  /** Null in what a search found. */
  updated: string | null
}

export interface ListedPull extends Omit<ListedIssue, 'state'> {
  state: 'open' | 'closed' | 'merged'
  draft: boolean
}

export interface Issues {
  issues: ListedIssue[]
  total: number
  next: number | null
}

export interface Pulls {
  pulls: ListedPull[]
  total: number
  next: number | null
}

export interface Comment {
  /** What `editComment` and `deleteComment` take. */
  url: string
  author: string | null
  created: string | null
  body: string
}

export interface Issue extends Omit<ListedIssue, 'comments'> {
  /** Why it was closed: `completed`, `not_planned` or `duplicate`. */
  reason: string | null
  assignees: string[]
  body: string
  comments: Comment[]
  /** False: GitHub left out some comments, to which `next` doesn't lead either. They are on the page. */
  complete: boolean
  next: string | null
}

export interface Pull extends Omit<ListedPull, 'labels' | 'comments' | 'updated'> {
  /** Null: it isn't merged. */
  merged: string | null
  mergedBy: string | null
  closed: string | null
  /** Where the changes are, and the branch that they are for. */
  from: { repo: string; branch: string; sha: string }
  into: string
  /** Whether it can be merged, in GitHub's words: `clean`, `blocked`, `behind`, `unstable`, `dirty` for conflicts, or `unknown`. */
  mergeState: string | null
  body: string
  commits: number
  files: { path: string; change: string; added: number; deleted: number }[]
  /** What each reviewer decided last: `approved` or `changes_requested`. */
  reviews: { author: string; state: string }[]
  checks: {
    /** Of all together, in GitHub’s words, such as `passed`. Null: there are none. */
    state: string | null
    all: { name: string; state: string; description: string | null; required: boolean; url: string | null }[]
  }
  /** What was written below it, also in reviews, from old to new. */
  comments: Comment[]
  /** What was written about lines of the code. */
  threads: Thread[]
  /** False: there is so much that GitHub left out some of the comments, threads or files. All are on its pages. */
  complete: boolean
}

export interface Thread {
  path: string
  /** Null: it is about the file. */
  line: number | null
  /** Whether the line is one of the `new` file, or one of the `old` that was taken out. */
  side: 'new' | 'old'
  resolved: boolean
  /** The code was changed since, so there is no line for it anymore. */
  outdated: boolean
  comments: Comment[]
}

export interface Run {
  id: string
  url: string
  workflow: string
  title: string
  number: number | null
  /** `queued`, `in_progress`, `completed`. */
  status: string
  /** `success`, `failure`, `cancelled`, `skipped`. Null: it isn't over. */
  conclusion: string | null
  branch: string | null
  actor: string | null
  created: string | null
  /** As GitHub writes it: `4m 13s`. */
  took: string | null
}
