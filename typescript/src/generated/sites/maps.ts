// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * All but the user’s lists and own reviews also works without an account. A place is found by its `id`, or by its address in Google
 * Maps. Answers are in English unless `language` says otherwise: only what Google itself writes, such as categories and steps, while
 * names and reviews stay as people wrote them.
 */
export interface Maps {
  /** Places by words: `coffee`, `Hanoi Opera House`, or an address, which gives where it is. Without `near`, say where in the words. */
  search(query: string, options?: Region & Around & Page): Promise<{ places: Place[]; next: string | null }>
  /** All about one place: also when it is open in the week ahead, when it is busy, and what it offers. */
  place(place: string, options?: Region): Promise<PlaceDetails>
  /** What people wrote about a place, with what its owner answered. 20 at most at once, and without an account 5 in all. */
  reviews(
    place: string,
    options?: Region & Page & { order?: 'relevant' | 'newest' | 'highest' | 'lowest' },
  ): Promise<{ reviews: Review[]; next: string | null }>
  /** Photos of a place. 50 at most at once. */
  photos(place: string, options?: Page): Promise<{ photos: Photo[]; next: string | null }>
  /** Saves a photo into the session, as large as Google has it. `photo`: a `url` of `photos()` or `reviews()`. */
  download(photo: string, path: string): Promise<void>
  /** What Google suggests while someone types. */
  suggest(text: string, options?: Region & Around): Promise<Suggestion[]>
  /** The address at a point, and the `id` of what is nearest. `search()` finds the point of an address. */
  address(at: Point, options?: Region): Promise<{ address: string; nearest: string | null }>
  /** Ways from one place to another, the best first. `[]`: Google finds none. */
  directions(from: Stop, to: Stop, options?: Region & Travel & { via?: Stop[] }): Promise<Directions>
  /** How far each of up to 10 places is, along the best way. */
  distances(from: Stop, to: Stop[], options?: Region & Travel): Promise<Distance[]>
  /** The user’s lists of saved places. */
  lists(): Promise<List[]>
  /** One of them with what is in it, up to 500 places. */
  list(id: string): Promise<List & { places: SavedPlace[] }>
  /** Changes: makes a list that only the user sees. */
  createList(name: string, options?: { description?: string }): Promise<List>
  /** Sends: deletes a list that the user made. Only sends when it is shared. */
  deleteList(id: string): Promise<void>
  /** Sends: saves a place into a list. Only sends when the list is shared. */
  save(place: string, list: string): Promise<void>
  /** Sends: takes a place out of a list. Only sends when the list is shared. */
  remove(place: string, list: string): Promise<void>
  /** The reviews that the user wrote. */
  myReviews(options?: Region & { after?: string }): Promise<{ reviews: OwnReview[]; next: string | null }>
}

export interface Region {
  /** Such as `vi` or `pt-BR`, and `en` unless given. */
  language?: string
  /** A country, such as `VN`: whose borders and habits Google goes by. Where the browser is unless given. */
  region?: string
}

export interface Around {
  /** A point, or words such as `Hoan Kiem, Hanoi`. */
  near?: Point | string
  /** In meters around `near`, and 3000 unless given. `search()` leaves out what is farther away. */
  radius?: number
}

export interface Page {
  /** 20 at most, unless said otherwise. */
  limit?: number
  /** Where to go on: `next` of the answer before, with the same options. */
  after?: string
}

export interface Point {
  lat: number
  lng: number
}

/** Words, an `id`, an address in Google Maps, or a point. */
export type Stop = string | Point

export interface Travel {
  /** `driving` unless given. */
  by?: 'driving' | 'transit' | 'walking' | 'cycling'
  /** When to leave, as clocks show it there: `2027-01-05T08:30`. Now unless given. */
  leave?: string
  /** Or when to be there. */
  arrive?: string
  avoid?: ('tolls' | 'highways' | 'ferries')[]
}

export interface Place {
  /** Null: it is only a point. */
  id: string | null
  /** Shows it in Google Maps. */
  url: string
  name: string
  category: string | null
  address: string | null
  at: Point
  /** 1 to 5. */
  rating: number | null
  /** How many reviews it has. */
  reviews: number | null
  /** Such as `$20–30`. */
  price: string | null
  phone: string | null
  website: string | null
  /** Null: nobody knows, or it has no hours. */
  openNow: boolean | null
  /** Such as `Open · Closes 10 PM`. */
  hours: string | null
  /** For good. */
  closed: boolean
}

export interface PlaceDetails extends Place {
  categories: string[]
  description: string | null
  /** Such as `7PH72VF5+P25`. */
  plusCode: string | null
  timeZone: string | null
  /** The next seven days. `hours`: as `9 AM–5 PM`, or a word such as `Closed`. `note`: such as a holiday. */
  week: { date: string; day: string; hours: string[]; note: string | null }[]
  /** How busy it usually is, from 0 to 100, at each hour. `day`: 1 is Monday. */
  busy: { day: number; hours: { hour: number; percent: number }[] }[]
  /** What it offers or has, and what it says it doesn’t: `{ group: 'Service options', name: 'Delivery', has: false }`. */
  attributes: { group: string; name: string; has: boolean }[]
  menu: string | null
  /** Where to reserve or order. */
  booking: string[]
}

export interface Review {
  id: string
  /** Shows it in Google Maps. */
  url: string | null
  author: string
  /** 1 to 5. Null: another site has it, with stars of its own. */
  rating: number | null
  /** As it was written. Null: only stars. */
  text: string | null
  /** By Google, when it is in another language. */
  translation: string | null
  written: string | null
  /** Links to photos, for `download()`. */
  photos: string[]
  /** What the owner answered. */
  answer: { text: string; written: string | null } | null
}

export interface OwnReview extends Review {
  place: { id: string; name: string; address: string | null } | null
}

export interface Photo {
  id: string
  url: string
  width: number | null
  height: number | null
  /** A date. */
  taken: string | null
}

export interface Suggestion {
  text: string
  /** Null: words to search for. */
  id: string | null
  name: string
  address: string | null
  at: Point | null
}

export interface Directions {
  /** What Google took `from` and `to` for. */
  from: string
  to: string
  /** Shows the way in Google Maps. */
  url: string
  routes: Route[]
}

export interface Route {
  by: 'driving' | 'transit' | 'walking' | 'cycling' | 'other'
  /** The main roads. */
  via: string | null
  meters: number | null
  seconds: number
  /** With the traffic of then. Null: not by car, or nobody knows. */
  secondsInTraffic: number | null
  leaves: string | null
  arrives: string | null
  /** Of the tickets, such as `₫10,000`. */
  price: string | null
  steps: Step[]
}

export interface Step {
  text: string
  meters: number | null
  seconds: number | null
  /** The bus, train or ferry to take. */
  ride: Ride | null
}

export interface Ride {
  /** Such as `Bus`. */
  vehicle: string
  line: string
  toward: string | null
  from: string
  to: string
  stops: number | null
  leaves: string | null
  arrives: string | null
}

export interface Distance {
  to: Stop
  /** Null, as `seconds`: there is no way. */
  meters: number | null
  seconds: number | null
  secondsInTraffic: number | null
}

export interface List {
  /** `favorites`, `want-to-go`, `travel-plans` and `saved` are Google’s own. */
  id: string
  name: string
  description: string | null
  count: number
  /** Others can see it. */
  shared: boolean
}

export interface SavedPlace {
  /** Null: it is only a point. */
  id: string | null
  name: string
  note: string | null
  at: Point | null
}
