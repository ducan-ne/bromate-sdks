// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Page } from '../../sites.ts'

/**
 * Pages and databases are given by their address or id. `workspace` is the id or the name of one from `workspaces()`: only needed when
 * there are several, and never for a page, which is found in any of them.
 */
export interface Notion {
  /** The accounts that the browser is signed in to, with their workspaces. */
  workspaces(): Promise<Account[]>
  /** Pages and databases, by their titles and what is in them, the best match first. `limit`: 100 at most, and 20 unless given. */
  search(query: string, options?: { limit?: number; workspace?: string }): Promise<Found[]>
  /** A page as a whole, as Markdown. Toggles are list items with ▸, and columns come one after another. */
  read(page: string, options?: { workspace?: string }): Promise<Document>
  /**
   * The rows of a database, as one of its views has them. `view`: its name or id, and the first unless given. `filter`: values by the
   * names of properties, which rows must all have, as in `{ Status: 'Done', Tags: 'urgent', Owner: null }`. Null: it is empty.
   * `limit`: 100 unless given.
   */
  query(
    database: string,
    options?: { view?: string; filter?: Filter; limit?: number; workspace?: string },
  ): Promise<Rows>
  /** The pages and databases directly in a page, or without one, those at the top of the workspace. */
  children(page?: string, options?: { workspace?: string }): Promise<Child[]>
  /** Opens a page or database in Notion. The page it answers with is `page` from then on. */
  open(page: string): Promise<Page>
}

export interface Account {
  id: string
  name: string
  email: string
  workspaces: { id: string; name: string; plan: string | null }[]
}

export interface Item {
  id: string
  url: string
  title: string
  type: 'page' | 'database'
  edited: string | null
}

export interface Found extends Item {
  /** The titles of what it is in, from the top. */
  path: string[]
  /** What it says where it matches. Null: its title does. */
  snippet: string | null
}

export interface Child extends Item {
  /** At the top of a workspace, where the sidebar has it: the name of a teamspace, `Private`, `Shared` or `Workspace`. */
  section: string | null
}

export interface Document extends Item {
  icon: string | null
  path: string[]
  created: string | null
  /** Of a row of a database, by their names. Else there are none. */
  properties: Record<string, Value>
  markdown: string
}

export interface Rows {
  id: string
  url: string
  title: string
  view: View
  views: View[]
  /** `options`: what a select, multi_select or status can be. */
  properties: { name: string; type: string; options: string[] | null }[]
  /** Formulas and rollups aren't in here, as only Notion's own page computes them. */
  rows: { id: string; url: string; title: string; properties: Record<string, Value> }[]
  /** There are more than `limit`. */
  more: boolean
}

export interface View {
  id: string
  name: string
  /** Such as `table`, `board`, `calendar`. */
  type: string
}

export type Filter = Record<string, string | number | boolean | null>

/**
 * By the type of the property: a text, a number, true or false, a list of texts (multi_select, person), a date, a list of files or
 * pages (file, relation).
 */
export type Value = string | number | boolean | null | string[] | DateValue | Link[]

/** Either a day, as in `2026-01-31`, or a time. */
export interface DateValue {
  start: string
  end: string | null
}

export interface Link {
  title: string
  url: string
}
