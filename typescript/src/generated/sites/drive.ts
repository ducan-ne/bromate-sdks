// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * A file or folder is given by its id or its address. `root` is “My Drive”, and a shared drive is a folder like others. `account` is the
 * number that the account has in `accounts`. Unless given, it is the one in the address, as in /drive/u/1/folders/…, and else 0.
 * Whoever has a shared folder has what is in it: so what puts something there, or takes it out, sends.
 */
export interface Drive {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /**
   * What is in a folder, “My Drive” unless given, with its folders first. `folder` also takes what Drive has at its side: `recent`,
   * `shared` (with this account), `starred` and `trash`, each with the latest first.
   */
  list(options?: Paging & { folder?: string; sort?: 'name' | 'changed' | 'size' }): Promise<Files>
  /**
   * Looks for words in names and contents, wherever a file is, the best match first. `"in quotes"` finds a phrase. The words may be
   * empty when an option is given. `owner`: an email address, or `me`. `changedAfter`: an ISO time.
   */
  search(
    query: string,
    options?: Paging & { type?: Type; owner?: string; changedAfter?: string },
  ): Promise<Files>
  /** All about a file or folder, with who has it and what this account may do with it. */
  file(file: string, options?: Options): Promise<FileDetails>
  /**
   * Saves a file into one of the session. Documents of Google are converted to `as`, or else to what the path ends
   * with: pdf, docx, odt, rtf, txt, md, html, epub, xlsx, ods, csv, tsv (both only the first sheet), pptx, odp, png, jpg, svg, zip. Google
   * gives those up to 10 MB.
   */
  download(file: string, path: string, options?: Options & { as?: string }): Promise<void>
  /**
   * Sends: uploads a file of the session into a folder, “My Drive” unless given. `convert`: makes a document, spreadsheet or presentation of
   * Google of it. `replaces`: a file that gets this content, and keeps its address, name and place.
   * Only sends when the folder, or the file that it replaces, is shared.
   */
  upload(
    path: string,
    options?: Options & { name?: string; folder?: string; replaces?: string; convert?: boolean },
  ): Promise<DriveFile>
  /** Sends: makes a folder, in “My Drive” unless `folder` is given. Only sends when that one is shared. */
  createFolder(name: string, options?: Options & { folder?: string }): Promise<DriveFile>
  /** Sends: gives a file or folder another name, which needs its ending. Only sends when it is shared. */
  rename(file: string, name: string, options?: Options): Promise<DriveFile>
  /** Sends: moves a file or folder into a folder. Only sends when that one is shared, or the one that it is in now. */
  move(file: string, folder: string, options?: Options): Promise<DriveFile>
  /** Sends: copies a file, not a folder, into “My Drive” unless `folder` is given. Only sends when that one is shared. */
  copy(file: string, options?: Options & { name?: string; folder?: string }): Promise<DriveFile>
  /** Changes: stars a file or folder. */
  star(file: string, options?: Options): Promise<void>
  /** Changes: takes the star away. */
  unstar(file: string, options?: Options): Promise<void>
  /** Sends: moves a file or folder to the trash, which Drive empties after 30 days. Only sends when it is shared: others lose it too. */
  trash(file: string, options?: Options): Promise<void>
  /** Sends: takes a file or folder out of the trash. Only sends when it is shared. */
  restore(file: string, options?: Options): Promise<void>
  /** Sends: gives a file or folder to a person or a group, by email address. Google mails them, with `message`, unless `notify` is false. */
  share(
    file: string,
    who: string,
    options: Options & { role: Role; message?: string; notify?: boolean },
  ): Promise<Access>
  /** Sends: lets everyone who has the link open a file or folder, and answers with the link. */
  shareWithLink(file: string, options: Options & { role: Role }): Promise<string>
  /** Sends: ends what `share` or `shareWithLink` gave. `who`: as in `sharedWith`, so an email address, or `anyone` for the link. */
  unshare(file: string, who: string, options?: Options): Promise<void>
}

export interface Options {
  account?: number
}

export interface Paging extends Options {
  /** How many, 100 at most, and 50 unless given. */
  limit?: number
  /** Where to go on: `next` of the answer before, with the same other options. */
  after?: string
}

export interface Account {
  account: number
  name: string
  email: string
}

export type Role = 'reader' | 'commenter' | 'writer'

/** `document`, `spreadsheet` and `presentation` are Google’s own. Files of Office are `docx`, `xlsx` and `pptx`. */
export type Type =
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'form'
  | 'drawing'
  | 'folder'
  | 'shortcut'
  | 'pdf'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'image'
  | 'video'
  | 'audio'
  | 'text'

export interface Files {
  files: DriveFile[]
  /** Null: there are no more. */
  next: string | null
}

export interface DriveFile {
  id: string
  name: string
  type: Type | 'other'
  mimeType: string
  /** In bytes. Null for folders and shortcuts. */
  size: number | null
  changed: string
  /** Null in a shared drive, which owns what is in it. */
  owner: { name: string; email: string } | null
  /** The id of the folder that it is in. Null: this account doesn’t see that one. */
  folder: string | null
  /** The id of the shared drive that it is in. */
  drive: string | null
  /** Whether others have it too. */
  shared: boolean
  address: string
  /** Of a shortcut: the id of what it leads to. */
  target: string | null
}

export interface FileDetails extends DriveFile {
  created: string
  description: string | null
  starred: boolean
  trashed: boolean
  /** Null: this account may not share it, so it doesn’t see who has it. */
  sharedWith: Access[] | null
  /** `add`: put something into it, as it is a folder. */
  may: {
    edit: boolean
    comment: boolean
    share: boolean
    download: boolean
    copy: boolean
    trash: boolean
    add: boolean
  }
}

export interface Access {
  /** An email address, the domain of an organization, or `anyone` who has the link. */
  who: string
  name: string | null
  type: 'user' | 'group' | 'domain' | 'anyone'
  /** `organizer` and `fileOrganizer` manage a shared drive. */
  role: Role | 'owner' | 'organizer' | 'fileOrganizer'
}
