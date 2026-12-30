// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * People and companies are given by their address or by the end of it: `ana-li` of /in/ana-li, `trustly` of /company/trustly.
 * LinkedIn is asked once a second at most, so take what one answer has before asking for the next.
 */
export interface LinkedIn {
  /** Who the browser is signed in as. */
  me(): Promise<Me>
  /** A person, with their experience and education. */
  profile(person: string): Promise<Profile>
  /** People on LinkedIn. 10 at once at most, and 10 unless given. LinkedIn only allows so many searches for people in a month. */
  searchPeople(query: string, options?: Paging): Promise<{ people: FoundPerson[]; next: number | null }>
  /** Companies on LinkedIn, as many at once. */
  searchCompanies(
    query: string,
    options?: Paging,
  ): Promise<{ companies: FoundCompany[]; next: number | null }>
  /** What a company says about itself. */
  company(company: string): Promise<Company>
  /** A job, by its address or its number. */
  job(job: string): Promise<Job>
  /** What a person posted or shared, the newest first. 50 at once at most, and 20 unless given. */
  posts(person: string, options?: Paging): Promise<{ posts: Post[]; next: number | null }>
  /** The inbox, the latest conversation first. 50 at once at most, and 20 unless given. */
  messages(options?: Going): Promise<{ conversations: Conversation[]; next: string | null }>
  /** What was written in a conversation, the latest message last. `next` leads to those before. By its id or its address. */
  conversation(id: string, options?: Going): Promise<{ messages: Message[]; next: string | null }>
  /** Invitations to connect that wait for an answer. 100 at once at most, and 50 unless given. */
  invitations(options?: Paging): Promise<{ invitations: Invitation[]; next: number | null }>
  /** Sends: a message to a person, or into a conversation by its id or its address. */
  message(to: string, text: string): Promise<SentMessage>
  /** Sends: asks a person to connect. `note`: 300 characters at most. LinkedIn only allows so many in a week. */
  invite(person: string, options?: { note?: string }): Promise<SentInvitation>
  /** Sends: connects the user with who invited them. By the `id` in `invitations()`. */
  accept(invitation: string): Promise<void>
  /** Changes: takes an invitation off the list. Who sent it isn’t told. */
  ignore(invitation: string): Promise<void>
  /** Sends: takes back an invitation of the user, by the `id` that `invite()` answered with. */
  withdraw(invitation: string): Promise<void>
}

export interface Paging {
  limit?: number
  /** Where to go on: `next` of the answer before. Null there: there are no more. */
  offset?: number
}

export interface Going {
  limit?: number
  /** Where to go on: `next` of the answer before. Null there: there are no more. */
  after?: string
}

export interface Me {
  id: string
  url: string
  name: string
  headline: string | null
  picture: string | null
}

export interface Profile extends Me {
  location: string | null
  experience: {
    title: string
    company: string | null
    location: string | null
    description: string | null
    /** `2020-01`, or `2020`. */
    from: string | null
    /** Null: until today. */
    to: string | null
  }[]
  education: { school: string; degree: string | null; from: string | null; to: string | null }[]
}

export interface FoundPerson {
  name: string
  /** Null for someone too far away, of whom LinkedIn doesn’t say who it is. */
  url: string | null
  headline: string | null
  location: string | null
  /** Why they were found, such as a job they had. */
  summary: string | null
  picture: string | null
  /** 1: connected with the user. 2: with someone who is. Null: further than 3. */
  degree: number | null
}

export interface FoundCompany {
  name: string
  url: string | null
  /** As LinkedIn writes it: `Financial Services • Stockholm`. */
  about: string | null
  /** `44K followers`. */
  followers: string | null
  summary: string | null
  logo: string | null
}

export interface Company {
  id: string
  url: string
  name: string
  tagline: string | null
  about: string | null
  industry: string | null
  /** `Privately Held`. */
  type: string | null
  /** How many say on LinkedIn that they work there. */
  employees: number | null
  /** What the company says: `1001-5000`, or `10001+`. */
  size: string | null
  followers: number | null
  founded: number | null
  headquarters: string | null
  specialties: string[]
  website: string | null
  logo: string | null
}

export interface Job {
  id: string
  url: string
  title: string
  company: string | null
  companyUrl: string | null
  location: string | null
  workplace: 'on-site' | 'hybrid' | 'remote' | null
  description: string
  posted: string | null
  open: boolean
  /** Where to apply on the company’s own site. Null: on LinkedIn. */
  applyUrl: string | null
}

export interface Post {
  id: string
  url: string
  /** Who wrote it, which is someone else when it was only shared. */
  author: string
  text: string
  published: string | null
  likes: number
  comments: number
  reposts: number
}

export interface Person {
  name: string
  headline: string | null
  url: string | null
}

export interface Conversation {
  id: string
  url: string
  /** Its title, or who else is in it. */
  title: string
  people: Person[]
  unread: boolean
  updated: string | null
  latest: Message | null
}

export interface Message {
  id: string
  from: Person
  /** The user wrote it. */
  mine: boolean
  sent: string | null
  text: string
  links: { url: string; text: string }[]
  attachments: {
    kind: 'file' | 'image' | 'audio' | 'video' | 'link' | 'meeting' | 'reply' | 'forward' | 'ad'
    title: string | null
    text: string | null
    url: string | null
  }[]
}

export interface SentMessage {
  id: string
  /** What `conversation()` takes. */
  conversation: string
  url: string
  sent: string | null
}

export interface SentInvitation {
  /** Null: it was sent, and LinkedIn didn’t say its id. */
  id: string | null
}

export interface Invitation {
  id: string
  from: Person
  message: string | null
  sent: string | null
}

export interface More {
  /** List your LinkedIn first-degree connections (name, headline, profile URL) */
  connections(options?: {
    /** Number of connections to return (max 500). Unless given: 20 */
    limit?: number
  }): Promise<
    Array<{
      rank: unknown
      name: unknown
      occupation: unknown
      public_id: unknown
      connected_at: unknown
      url: unknown
    }>
  >

  /** Search LinkedIn jobs */
  searchJobs(
    /** Job search keywords */
    query: string,
    options?: {
      /** Location text such as San Francisco Bay Area */
      location?: string
      /** Number of jobs to return (max 100) */
      limit?: number
      /** Result offset for pagination. Unless given: 0 */
      start?: number
      /** Include full job description and apply URL (slower) */
      details?: boolean
      /** Comma-separated company names or LinkedIn company IDs */
      company?: string
      /** Comma-separated: internship, entry, associate, mid-senior, director, executive */
      experienceLevel?: string
      /** Comma-separated: full-time, part-time, contract, temporary, volunteer, internship, other */
      jobType?: string
      /** One of: any, month, week, 24h */
      datePosted?: string
      /** Comma-separated: on-site, hybrid, remote */
      remote?: string
    },
  ): Promise<
    Array<{
      rank: unknown
      title: unknown
      company: unknown
      location: unknown
      listed: unknown
      salary: unknown
      url: unknown
    }>
  >

  /** List pending LinkedIn sent invitations for CRM reconciliation */
  sentInvitations(): Promise<
    Array<{ rank: unknown; name: unknown; profile_url: unknown; invited_date_text: unknown }>
  >
}
