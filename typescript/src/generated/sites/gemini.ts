// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Google Gemini answers prompts with text, and can read images, audio, video and documents from the session.
 */
export interface Gemini {
  /** The Google accounts that the browser is signed in to. */
  accounts(): Promise<Account[]>
  /** The models that this account can use. */
  models(options?: Place): Promise<Model[]>
  /** The account's plan and remaining usage windows. */
  usage(options?: Place): Promise<Usage>
  /**
   * Asks Gemini a prompt, with optional files from the session. Returns the Markdown reply and a `chat` token that
   * continues the same conversation on the next `ask`.
   */
  ask(prompt: string, options?: AskOptions): Promise<Reply>
}

export interface Place {
  /** The number that the account has in Google’s addresses, and 0 unless given. */
  account?: number
}

export interface AskOptions extends Place {
  /** Name, label or id of one of `models()` (such as `pro` or `flash`). The first model unless given. */
  model?: string
  /** Thinking level: `medium` unless given. */
  thinking?: 'low' | 'medium' | 'high'
  /** Paths of files in the session (images, video, audio, documents) to attach. */
  files?: string[]
  /** The `chat` token returned by an earlier `ask` to continue that conversation. */
  chat?: string
}

export interface Account {
  account: number
  name: string
  email: string
}

export interface Model {
  id: string
  name: string
  label: string
  description: string
}

export interface UsageWindow {
  left: number | null
  total: number | null
  used: number | null
  /** Unix timestamp in seconds when this window resets, or null before it starts. */
  resets: number | null
}

export interface Usage {
  plan: string
  hours5: UsageWindow | null
  weekly: UsageWindow | null
}

export interface Reply {
  text: string
  url: string | null
  model: string
  /** Pass as `chat` in a follow-up `ask` to continue this conversation. */
  chat: string
}
