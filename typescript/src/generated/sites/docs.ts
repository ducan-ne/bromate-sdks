// Made from the public API of Bromate. What is changed here is lost the next time.

import type { Page } from '../../sites.ts'

/**
 * A document is given by its address or its id. An address keeps the account that is in it, as in `/document/u/1/d/…`: an id is
 * read as the first account of the browser.
 */
export interface Docs {
  /**
   * All that a document says, as Markdown unless given, and without its pictures. `text` has the words that `edit` looks for. `tab`:
   * only that one, by its id in the address, as in `t.0`. More than 10 MB can’t be read, pictures counted: only `text` never has any.
   */
  read(document: string, options?: { format?: 'markdown' | 'text' | 'html'; tab?: string }): Promise<string>
  /** Saves a document into a file of the session. `format`: what the path ends with unless given. */
  export(
    document: string,
    path: string,
    options?: { format?: 'pdf' | 'docx' | 'md' | 'txt' | 'html' | 'epub'; tab?: string },
  ): Promise<void>
  /** Opens a document in its editor. The page it answers with is `page` from then on. */
  open(document: string): Promise<Page>
  /**
   * Sends: replaces texts in a document, and looks whether they are there then. Only sends when the document is shared. `find` is word for word what is there now, once, and within
   * one tab: the one in the address, or else the first. If one isn’t found, nothing is changed. `suggest`: as suggestions, which someone accepts later.
   * It works in the editor, which stays open. Like the functions below, it answers with its page.
   */
  edit(document: string, changes: Change | Change[], options?: { suggest?: boolean }): Promise<Page>
  /**
   * Sends: adds paragraphs at the end of a document, or after the paragraph that has the words `after`. Only sends when it is shared. `html`: with headings, lists,
   * links and tables.
   */
  insert(
    document: string,
    content: { text: string } | { html: string },
    options?: { after?: string; suggest?: boolean },
  ): Promise<Page>
  /** Sends: a comment on words that are in a document once. Google mails it to whom the document belongs to. */
  comment(document: string, words: string, comment: string): Promise<Page>
}

export interface Change {
  find: string
  /** Empty takes out what was found. */
  replace: string
  /** Wherever it is, and not only when it is there once. */
  all?: boolean
}
