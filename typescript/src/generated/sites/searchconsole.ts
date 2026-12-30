// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Google Search Console: how sites do in Google's search. `property` is one of `properties()`, such as `sc-domain:example.com` or
 * `https://example.com/`. `account` is always the number that the account has in Google's addresses, as in /u/1, and 0 unless given.
 */
export interface SearchConsole {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** The properties that the account can open. */
  properties(options?: { account?: number }): Promise<string[]>
  /** Clicks and impressions in Google's search, in the last 28 days unless `from` and `to` are given. */
  performance(property: string, options?: PerformanceOptions): Promise<Performance>
  /** How many pages Google has in its index, and why others aren't there. */
  indexing(property: string, options?: { account?: number }): Promise<Indexing>
  /** Pages that have one of the `reasons` of `indexing()`. Google shows 1,000 at most. */
  pages(property: string, reason: string, options?: { limit?: number; account?: number }): Promise<Page[]>
  /** The sitemaps that were submitted. */
  sitemaps(property: string, options?: { account?: number }): Promise<Sitemap[]>
  /** What Google knows of one page of the property, by its whole address. */
  inspect(property: string, url: string, options?: { account?: number }): Promise<Inspection>
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface PerformanceOptions {
  /** What each row is about: `query` unless given. */
  by?: 'query' | 'page' | 'country' | 'device' | 'date'
  /** Days as `2026-12-24`, both included and both given. Google keeps 16 months, and the last days come late. */
  from?: string
  to?: string
  /** Where people searched: `web` unless given. */
  search?: 'web' | 'image' | 'video' | 'news'
  /** Only searches with this in them. */
  query?: string
  /** Only pages with this in their address. */
  page?: string
  /** `query` and `page` are the whole search and the whole address. */
  exact?: boolean
  /** Three letters, as in the rows by country: `usa`. */
  country?: string
  device?: 'desktop' | 'mobile' | 'tablet'
  /** 100 unless given, and 1,000 at most, which is all that Google shows. */
  limit?: number
  account?: number
}

export interface Numbers {
  clicks: number
  impressions: number
  /** Clicks for each impression, from 0 to 1. Null: there were no impressions. */
  ctr: number | null
  /** The average position in the results, where 1 is the first. */
  position: number | null
}

export interface Performance {
  /** Of everything that was asked for. The rows can add up to less, as Google leaves out rare searches, and to more by page. */
  total: Numbers
  /** Those with the most clicks first, and the latest day first. */
  rows: Row[]
}

export interface Row extends Numbers {
  /** The search, address, country, device or day. */
  key: string
}

export interface Indexing {
  /** The day that these numbers are of. Null: Google has none yet. */
  day: string | null
  indexed: number
  notIndexed: number
  /** In Google's words, such as `NOT_FOUND`. `indexed`: these pages are in the index, with a problem. */
  reasons: { reason: string; pages: number; indexed: boolean }[]
}

export interface Page {
  url: string
  /** Null: Google hasn't read it. */
  lastCrawl: string | null
}

export interface Sitemap {
  url: string
  submitted: string | null
  /** Null: Google hasn't read it. */
  lastRead: string | null
  /** How many addresses Google found in it. */
  pages: number
}

export interface Inspection {
  url: string
  indexed: boolean
  /** Why not, or what is wrong, as in `indexing()`. `UNKNOWN_TO_GOOGLE`: it never heard of the page. `OTHER`: open the page to see. */
  reason: string | null
  lastCrawl: string | null
  /** By robots.txt. In all of these, null means that Google doesn't know. */
  crawlAllowed: boolean | null
  /** What came of the last try to get the page. */
  fetch: 'ok' | 'blocked' | 'not found' | 'refused' | 'server error' | 'other' | null
  /** Not by a `noindex`. */
  indexingAllowed: boolean | null
  /** The address that the page calls its own. */
  userCanonical: string | null
  /** The address that Google took instead of it and its copies. */
  googleCanonical: string | null
  /** Pages that link to it. */
  referring: string[]
}
