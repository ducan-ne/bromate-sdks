// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Page } from '../../sites.ts'

/**
 * A spreadsheet is given by its address or its id. An address keeps the account that is in it, as in `/spreadsheets/u/1/d/…`: an id
 * is read as the first account of the browser. `sheet` is one of its tabs, by its name as a text or by its gid as a number. Without
 * it, it is the one in the address, and else the first.
 */
export interface Sheets {
  /** The title of a spreadsheet and its tabs, with how large their grids are, empty cells counted. */
  sheets(spreadsheet: string): Promise<Spreadsheet>
  /**
   * The values as rows, each as the sheet shows it: texts like `$1,200.50`. `range`: `A1:C20`, `A:C`, `2:5` or `B2:D`. What is empty
   * after the last row and column with something isn’t there.
   */
  read(spreadsheet: string, options?: { sheet?: string | number; range?: string }): Promise<string[][]>
  /**
   * What is behind the values: formulas, notes, links, dropdowns and how cells look. Empty cells aren’t there. More than 50,000
   * cells are asked for in parts, with `range`. What it doesn’t have: pictures, charts, and colors that a rule gives
   * (conditional formatting).
   */
  cells(spreadsheet: string, options?: { sheet?: string | number; range?: string }): Promise<Cells>
  /**
   * Saves a spreadsheet into a file of the session. `format`: what the path ends with unless given. `csv` and `tsv` have one sheet,
   * the others all of them unless `sheet` is given.
   */
  export(
    spreadsheet: string,
    path: string,
    options?: { format?: 'xlsx' | 'csv' | 'tsv' | 'pdf' | 'ods'; sheet?: string | number },
  ): Promise<void>
  /** Opens a spreadsheet in its editor, with `range` selected. The page it answers with is `page` from then on. */
  open(spreadsheet: string, options?: { sheet?: string | number; range?: string }): Promise<Page>
  /**
   * Sends: writes rows into the cells from `cell` on, such as `B2`, over what is there. Only sends when the spreadsheet is shared. Each value is taken as if someone typed it:
   * `=SUM(A1:A3)` is a formula, and null or an empty text empties the cell. It answers with what these cells show then. It works
   * in the editor, which it opens as `page`, and which stays open.
   */
  write(
    spreadsheet: string,
    cell: string,
    rows: (string | number | boolean | null)[][],
    options?: { sheet?: string | number },
  ): Promise<string[][]>
}

export interface Spreadsheet {
  title: string
  sheets: { name: string; gid: number; rows: number | null; columns: number | null }[]
}

export interface Cells {
  cells: Cell[]
  /** Ranges that are merged into one cell, their first. */
  merged: string[]
  /** `from`: the range that the options are taken from. Either it or `options` is there. */
  dropdowns: { ranges: string[]; options: string[] | null; from: string | null }[]
}

export interface Cell {
  /** As in `B2`. */
  cell: string
  /** As it is, not as it is shown. A date is an ISO text. */
  value: string | number | boolean | null
  /** With its `=`. */
  formula: string | null
  note: string | null
  /** What people wrote to each other about it, with their names and when. */
  comments: string | null
  /** Within the spreadsheet, it is `#` with the range. */
  link: string | null
  /** Null: nothing is special about it. */
  format: Format | null
}

/** Only what is set. */
export interface Format {
  bold?: true
  italic?: true
  underline?: true
  strikethrough?: true
  /** As in `#1155CC`, unless it is black. */
  color?: string
  /** Unless it is white. */
  background?: string
  align?: string
  /** How numbers and dates are written, as in `0.00%` or `m/d/yyyy`. */
  numbers?: string
}
