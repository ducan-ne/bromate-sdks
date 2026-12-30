// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Google Ads: what campaigns cost and bring, and changes to them. `customer` is the `id` of one of `customers()`. Money is in the currency of
 * the customer. `account` is always the number that the Google account has in Google's addresses, as in /u/1, and 0 unless given.
 */
export interface GoogleAds {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** The customers that the account can open by itself. Those that it only has through a manager account aren't here. */
  customers(options?: AccountOption): Promise<Customer[]>
  /** The campaigns that weren't removed, with their numbers in these days, the most expensive first. */
  campaigns(customer: string, options?: ListOptions): Promise<Found<Campaign>>
  /** The ad groups that weren't removed, in the same way. */
  adGroups(customer: string, options?: ListOptions): Promise<Found<AdGroup>>
  /** The ads, with what a responsive search ad says. */
  ads(customer: string, options?: ListOptions): Promise<Found<Ad>>
  /** The keywords that ads are shown for. */
  keywords(customer: string, options?: ListOptions): Promise<Found<Keyword>>
  /** What people searched for when they saw the ads. Google leaves out what few searched for. */
  searchTerms(customer: string, options?: ListOptions): Promise<Found<SearchTerm>>
  /** Keywords that ads aren't shown for, of campaigns and of ad groups. */
  negativeKeywords(customer: string, options?: WithinOptions): Promise<NegativeKeyword[]>
  /** The numbers of each day, the earliest first: of the customer, a campaign or an ad group. */
  daily(customer: string, options?: DaysOptions): Promise<(Numbers & { day: string })[]>
  /** Changes: pauses a campaign, an ad group, an ad or a keyword, by its `id`. */
  pause(customer: string, what: Kind, id: string, options?: AccountOption): Promise<void>
  /** Sends: enables it again, which can spend money. */
  enable(customer: string, what: Kind, id: string, options?: AccountOption): Promise<void>
  /**
   * Sends: gives a campaign another budget for a day. To lower it only changes something. Google asks the user to confirm in the browser
   * that it is them for some that are higher, and refuses it here.
   */
  setBudget(customer: string, campaign: string, amount: number, options?: AccountOption): Promise<void>
  /** Sends: adds keywords to an ad group. */
  addKeywords(
    customer: string,
    adGroup: string,
    keywords: NewKeyword[],
    options?: AccountOption,
  ): Promise<void>
  /** Changes: keeps ads from being shown for these, in all of a campaign or in an ad group. */
  addNegativeKeywords(
    customer: string,
    where: { campaign: string } | { adGroup: string },
    keywords: NewKeyword[],
    options?: AccountOption,
  ): Promise<void>
  /**
   * Sends: removes keywords for good, by their `id`s. Only sends when negative ones are among them, as ads are shown for these again.
   */
  removeKeywords(customer: string, ids: string[], options?: AccountOption): Promise<void>
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface AccountOption {
  account?: number
}

export interface Customer {
  /** Such as `123-456-7890`. */
  id: string
  /** Empty when it has none. */
  name: string
  /** Null: Google doesn't say it. */
  state: 'enabled' | 'disabled' | 'suspended' | 'closed' | 'draft' | null
  /** A manager account has no campaigns of its own. */
  manager: boolean
}

export type Kind = 'campaign' | 'adGroup' | 'ad' | 'keyword'

export interface WithinOptions extends AccountOption {
  /** The `id` of a campaign or an ad group, for only what is in it. */
  campaign?: string
  adGroup?: string
}

export interface DaysOptions extends WithinOptions {
  /** Days as `2026-12-24`, both included and both given. The last 30 days before today unless given. */
  from?: string
  to?: string
}

export interface ListOptions extends DaysOptions {
  /** 100 unless given, and 500 at most. */
  limit?: number
  /** `next` of the answer before, with the same options. */
  after?: string
}

export interface Found<Row> {
  rows: Row[]
  /** Of everything that was asked for, also of rows that aren't here. */
  total: Numbers
  /** Such as `VND`. */
  currency: string
  /** How many rows there are in all. */
  count: number
  /** Null: there are no more. */
  next: string | null
}

export interface Numbers {
  impressions: number
  clicks: number
  cost: number
  conversions: number
  conversionValue: number
}

/** What the user set. */
export type State = 'enabled' | 'paused'

/** Whether ads are shown, and why not, in Google's words: `NOT_ELIGIBLE` and `['HAS_ADS_DISAPPROVED']`. */
export interface Serving {
  state: State
  serving: string
  reasons: string[]
}

export interface Campaign extends Serving, Numbers {
  id: string
  name: string
  /** Such as `Search` or `Performance Max`. */
  type: string
  /** For a day. Null: it is for all of the time that the campaign runs. */
  budget: number | null
  /** Whether other campaigns spend the same budget. */
  budgetIsShared: boolean
}

export interface AdGroup extends Serving, Numbers {
  id: string
  name: string
  campaign: string
  campaignName: string
}

export interface Ad extends Serving, Numbers {
  id: string
  /** In Google's words, such as `VERSATILE_TEXT_AD` for a responsive search ad. */
  type: string
  urls: string[]
  /** Only those of responsive search ads are here. */
  headlines: string[]
  descriptions: string[]
  campaign: string
  campaignName: string
  adGroup: string
  adGroupName: string
}

export type Match = 'exact' | 'phrase' | 'broad'

export interface Keyword extends Serving, Numbers {
  id: string
  text: string
  match: Match
  /** From 1 to 10. Null: Google has none. */
  qualityScore: number | null
  campaign: string
  campaignName: string
  adGroup: string
  adGroupName: string
}

export interface SearchTerm extends Numbers {
  text: string
  /** How it fits the keyword, in Google's words, such as `NEAR_EXACT`. */
  match: string
  /** Whether it is a keyword already, or a negative one. */
  state: 'added' | 'excluded' | 'addedAndExcluded' | 'none' | null
  campaign: string
  campaignName: string
  adGroup: string
  adGroupName: string
}

export interface NewKeyword {
  text: string
  match: Match
}

export interface NegativeKeyword {
  id: string
  text: string
  match: Match
  campaign: string
  /** Null: it is of all of the campaign. */
  adGroup: string | null
}
