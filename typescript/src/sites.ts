import { type Client, pathOf, type RequestOptions } from './client.ts'
import type { NewSiteCall, SiteAnswer } from './generated/types.ts'

/** Where functions of sites are called, and how. */
export interface SiteOptions extends RequestOptions, Omit<NewSiteCall, 'args' | 'callKey'> {}

/** What a script has as `page`. It stays open in the session that it was opened in. */
export interface Page {
  readonly url: string
}

type Name<Functions> = keyof Functions & string

/** The functions of a site. Each is a request, and answers with its result alone. */
export function functionsOf<Functions>(
  client: Client,
  options: SiteOptions | undefined,
  site: string,
  names: ReadonlyArray<Name<Functions>>,
): Functions {
  const { browserId, sessionId, confirmed, ...request } = options ?? {}
  const call = async (name: string, args: ReadonlyArray<unknown>) => {
    const body: NewSiteCall = { args, browserId, sessionId, confirmed }
    const path = pathOf`/v1/sites/${site}/${name}`
    return (await client.request<SiteAnswer>('POST', path, { ...request, body, takesMinutes: true })).result
  }
  return Object.fromEntries(
    names.map((name) => [name, (...args: ReadonlyArray<unknown>) => call(name, args)]),
  ) as Functions
}
