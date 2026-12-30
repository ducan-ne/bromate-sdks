// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Google Analytics 4: who comes to sites and apps, and what they do there. `property` is the `id` of one of `properties()`. `account` is
 * always the number that the Google account has in Google's addresses, as in /u/1, and 0 unless given.
 */
export interface Analytics {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** The properties that the account can open. */
  properties(options?: { account?: number }): Promise<Property[]>
  /**
   * Numbers of a property, for each value of `by`: `report(id, { by: ['pagePath'], metrics: ['screenPageViews'] })`. Without `by`, there is
   * only the total. Analytics doesn't take all of them together.
   */
  report(property: string, options?: ReportOptions): Promise<Report>
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface Property {
  id: string
  name: string
  /** The account of Analytics that it is in. */
  in: string
}

/** What rows are about, in the names of Google's API. `sessionChannel` is how people came: `Direct`, `Organic Search`. */
export type Dimension =
  | 'date'
  | 'hour'
  | 'dayOfWeekName'
  | 'pagePath'
  | 'pageTitle'
  | 'landingPage'
  | 'hostName'
  | 'eventName'
  | 'searchTerm'
  | 'country'
  | 'region'
  | 'city'
  | 'language'
  | 'deviceCategory'
  | 'browser'
  | 'operatingSystem'
  | 'platform'
  | 'newVsReturning'
  | 'sessionChannel'
  | 'sessionSource'
  | 'sessionMedium'
  | 'sessionSourceMedium'
  | 'sessionCampaignName'
  | 'firstUserChannel'
  | 'firstUserSource'
  | 'firstUserMedium'
  | 'firstUserSourceMedium'
  | 'firstUserCampaignName'

/** `engagementRate` is from 0 to 1, `userEngagementDuration` in seconds, and `totalRevenue` in the currency of the property. */
export type Metric =
  | 'activeUsers'
  | 'totalUsers'
  | 'newUsers'
  | 'sessions'
  | 'engagedSessions'
  | 'engagementRate'
  | 'userEngagementDuration'
  | 'screenPageViews'
  | 'eventCount'
  | 'keyEvents'
  | 'purchases'
  | 'totalRevenue'

export interface ReportOptions {
  /** 5 at most. */
  by?: Dimension[]
  /** `activeUsers`, `sessions` and `screenPageViews` unless given, and 10 at most. */
  metrics?: Metric[]
  /** Days as `2026-12-24`, both included and both given. The last 28 days before today unless given. */
  from?: string
  to?: string
  /** Only what is exactly this: `{ country: 'Vietnam' }`. All of them have to fit. */
  where?: Record<string, string>
  /** Only what has this in it: `{ pagePath: '/blog/' }`. */
  contains?: Record<string, string>
  /** 100 unless given, and 1,000 at most. */
  limit?: number
  /** `next` of the answer before, with the same options. */
  after?: string
  account?: number
}

export interface Report {
  /** Of everything that was asked for, also of rows that aren't here. Someone who is in two rows is counted once. */
  total: Record<string, number>
  /** By the names that were asked for. The latest day first when `by` begins with `date`, and else the largest first metric. */
  rows: Record<string, string | number>[]
  /** How many rows there are in all. */
  count: number
  /** Null: there are no more. */
  next: string | null
}
