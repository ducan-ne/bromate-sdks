// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Times are texts such as `2026-03-10T15:00`, which is meant in the time zone of the calendar, or `2026-03-10T15:00+01:00`, or a
 * `Date`. A date alone, `2026-03-10`, is the whole day: as an `end` or `to`, it is the last day, and still belongs to it.
 * Events are found by their `id`, or by their address in Google Calendar.
 */
export interface Calendar {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** The user’s calendars, and those of others that are in their list. */
  calendars(options?: { account?: number }): Promise<CalendarInfo[]>
  /**
   * What takes place from now on, in the order it begins. An event that repeats is there each time, and the `id` is about this one
   * time only. Its `seriesId` is about all of them: each function below takes either, and does it to the one time or to all.
   */
  events(options?: Place & Search): Promise<{ events: Event[]; next: string | null }>
  /** All about one event. */
  event(id: string, options?: Place): Promise<Event>
  /** When people aren’t free, by their email address, or calendars, by their id. 50 at most. `from`: now unless given. */
  busy(asked: { calendars: string[]; from?: Time; to: Time; account?: number }): Promise<Busy[]>
  /**
   * Sends: makes an event. All `guests` get an invitation. Only sends when there are any, or in a calendar that isn’t the user’s own,
   * where others see it.
   */
  create(
    event: Place & Details & { title: string; start: Time; end: Time; guests?: string[] },
  ): Promise<Event>
  /**
   * Sends: changes only what is given of an event, and an empty text takes away what is there. Only sends when anyone else is in it
   * before or after, who is told, or in a calendar that isn’t the user’s own. A `start` without an `end` moves the event, which stays
   * as long as it is. For a series, `start` is that of its first time: its times then have other ids, and what was changed for one
   * of them alone is undone.
   */
  change(
    id: string,
    changes: Place &
      Details & { title?: string; start?: Time; end?: Time; addGuests?: string[]; removeGuests?: string[] },
  ): Promise<Event>
  /** Sends: deletes an event. Only sends when anyone else is in it, who is told, or in a calendar that isn’t the user’s own. */
  delete(id: string, options?: Place): Promise<void>
  /** Sends: the user’s answer to an invitation. `note`: what the others read next to it. */
  respond(id: string, answer: Answer, options?: Place & { note?: string }): Promise<Event>
}

export interface Place {
  /** The number that the account has in Google’s addresses, as in /calendar/u/1, and 0 unless given. */
  account?: number
  /** An `id` of `calendars()`, and the user’s main calendar unless given. */
  calendar?: string
}

export type Time = string | Date
export type Answer = 'yes' | 'no' | 'maybe'

export interface Search {
  from?: Time
  to?: Time
  /** Words in the title, the description, the location, or the names and addresses of who is in it. */
  query?: string
  /** 250 at most, and 50 unless given. Google can give fewer, also when there are more. */
  limit?: number
  /** Where to go on: `next` of the answer before, with the same options. Null there: there are no more. */
  after?: string
}

export interface Details {
  description?: string
  location?: string
  /** True adds a link of Google Meet. False takes it away. */
  meet?: boolean
  /** A rule such as `FREQ=WEEKLY;BYDAY=TU;COUNT=10`, or `…;UNTIL=20260630T220000Z`, and more lines such as `EXDATE…` in a list. */
  repeats?: string | string[]
  /** How many minutes before it the user is reminded, five times at most. None: `[]`. The calendar’s own unless given. */
  reminders?: number[]
  /** Such as `Europe/Stockholm`: where times without an offset are meant, and in which the event repeats. */
  timeZone?: string
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface CalendarInfo {
  id: string
  name: string
  /** The user’s main one. */
  main: boolean
  /** `busy`: only see when it isn’t free. */
  access: 'own' | 'write' | 'read' | 'busy'
  timeZone: string
}

export interface Event {
  id: string
  /** The id of all times together. Null: it takes place once, or it is the series itself. */
  seriesId: string | null
  calendar: string
  url: string
  /** Null: it has none, or the user may not see it. */
  title: string | null
  /** Can be HTML. */
  description: string | null
  location: string | null
  allDay: boolean
  /** A time with its offset, or a date for an all-day event. */
  start: string
  /** For an all-day event, its last day. */
  end: string
  timeZone: string | null
  /** Only a series has its rules. */
  repeats: string[] | null
  organizer: Person | null
  guests: (Person & { answer: Answer | null; optional: boolean; note: string | null })[]
  /** The user’s own. Null: they didn’t answer, or aren’t a guest. */
  answer: Answer | null
  /** Where to join online. Google can need a moment for a new link: then `event()` has it a little later. */
  meet: string | null
  /** In minutes before it. Null: those of the calendar. */
  reminders: number[] | null
  /** The user isn’t free then. */
  busy: boolean
  kind: 'event' | 'birthday' | 'focusTime' | 'fromGmail' | 'outOfOffice' | 'workingLocation'
}

export interface Person {
  name: string | null
  email: string
}

export interface Busy {
  /** As it was given. */
  calendar: string
  /** Null: nobody knows, as there is no such calendar or the user may not see it. */
  busy: { start: string; end: string }[] | null
}
