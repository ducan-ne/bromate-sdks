# Bromate for TypeScript

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace, from your own programs: with the logins they have
there, while they watch, and with their help where a program gets stuck.

```sh
npm install bromate
```

```ts
import { Bromate } from 'bromate'
import { chromium } from 'playwright-core'

const bromate = new Bromate() // The key is in BROMATE_API_KEY

const { data: browsers } = await bromate.browsers.list()
const online = browsers.find((browser) => browser.online)!

await using session = await bromate.sessions.create({ browserId: online.id, title: 'Checking prices' })
const browser = await chromium.connectOverCDP(session.transport())
const page = await browser.contexts()[0]!.newPage()
await page.goto('https://example.com')
```

`await using` ends the session at the end of the block, also when something in it fails. Without it, call `session.end()`. With
Puppeteer, connect with `puppeteer.connect({ transport: session.transport(), defaultViewport: null })`.

You make a key under “Who has access” in Bromate, where you also choose which browsers it is for and what it may do there.

## Reading a page

To know what a page says, you need no session:

```ts
const page = await bromate.scrape({ url: 'https://example.com', formats: ['markdown', 'links'] })
console.log(page.title, page.markdown)
```

It opens in the browser of a person, with their logins, and closes again. Give a `browserId` when more than one is online. If
the page can't be read, it throws a `PageNotReadError`, whose `body.reason` says why.

## Sites

For sites such as Gmail, Slack and GitHub, there are functions with their types. The browser asks the site as its own pages do, with the
login of the person who uses it:

```ts
const { threads } = await bromate.sites.gmail.search('from:ana is:unread', { limit: 10 })
const { messages } = await bromate.sites.gmail.read(threads[0]!.threadId)
```

`bromate.sites.with({ browserId, sessionId, confirmed })` has the same functions, called in that browser or session, or as confirmed by a
person. With a key that has to ask first, sending throws a `NeedsConfirmationError` without it. After a `MaybeSentError`, a `ConnectionError`
or a `TimeoutError`, look on the site before you send again: the SDK never does that by itself.

`bromate.sites.call('gmail', 'list', { args: [{ limit: 10 }] })` calls a function by its name, and also says in which session it was done.

## Files

Playwright and Puppeteer have files as with a browser of your own:

```ts
const [download] = await Promise.all([page.waitForEvent('download'), page.getByText('December').click()])
await download.saveAs('./december.pdf')
await page.getByLabel('Invoice').setInputFiles('./invoice.pdf')
```

For downloads, the person whose browser it is has to turn on “Allow access to file URLs” for Bromate, in `chrome://extensions`.
`session.transport()` brings the files to your computer. Other tools connect to `session.cdpUrl`, and find them in `session.downloads`.

## Sharing files with an agent

A session has files of its own, which the scripts of an agent work on. The agent needs the same key, and the session's id as the name of
its session:

```ts
await session.files.write('/in/shoes.csv', await readFile('shoes.csv')) // Or a text
// The agent works in the session.
const bytes = await session.files.read('/cheapest.csv')
```

There are also `list()` and `remove()`. They are there while the session is open, up to 1 GB each. A file that isn't there
is a `FileNotFoundError`.

A large file doesn't have to be in memory. Give a `Blob` of the one on the disk, and it is read while it is sent:

```ts
import { openAsBlob } from 'node:fs'

await session.files.write('/film.mp4', await openAsBlob('film.mp4')) // In Bun: Bun.file('film.mp4')
```

What is larger than 25 MB goes in parts, one after another, and a part that fails is sent again. For somebody else to send the file, such as
a person on a page of yours, `session.files.createUpload({ path, size })` makes the addresses for that, which need no key.

## Asking a person

```ts
const handoff = await session.handoffs.create({ message: 'Sign in to the shop' })
const { status, reason } = await handoff.wait()
if (status !== 'done') throw new Error(`Nobody signed in: ${reason ?? status}`)
```

The members of the workspace are asked in the page the program used last. Stay connected while you wait. Nobody has to answer: after ten
minutes the `status` is `expired`.

## Errors

Everything the SDK throws is a `BromateError`. What the API answers with is an `ApiError`, with its `status`, and each error it documents
has a class:

```ts
import { BrowserOfflineError } from 'bromate'

try {
  await bromate.sessions.create({ browserId })
} catch (error) {
  if (error instanceof BrowserOfflineError) console.log('Try again when the browser is open.')
  else throw error
}
```

`ConnectionError` is thrown when Bromate can't be reached, and `TimeoutError`, which is one too, when it doesn't answer in time.

A request that fails is sent again twice, after half a second and a second, when the connection was lost or the API had an error of its own.
One that starts something is only sent again when the API was too busy to look at it, so nothing is started twice.

## Options

| Option       | By default                                               | What                                                |
| ------------ | -------------------------------------------------------- | --------------------------------------------------- |
| `apiKey`     | `BROMATE_API_KEY`                                        | The key                                             |
| `baseUrl`    | `BROMATE_BASE_URL`, or else `https://api.bromate.co`     | Where the API is                                    |
| `timeout`    | `60_000`, and `600_000` for files and functions of sites | How many milliseconds one try of a request may take |
| `maxRetries` | `2`                                                      | How often a request that failed is sent again       |
| `headers`    |                                                          | Sent with every request                             |
| `fetch`      | The global one                                           | What sends the requests                             |

Files and functions of sites have ten minutes by default, as some of those upload a video first. The `fetch` of Node.js and that of Bun give
up after five minutes in which nothing came, whatever the `timeout` is. For longer calls, give one that waits, such as undici's with an
`Agent` whose `headersTimeout` is `0`.

`timeout`, `maxRetries` and `headers` can be given to a single call as well, and a `signal` that ends it:

```ts
await bromate.browsers.list({ timeout: 5_000, signal: AbortSignal.timeout(20_000) })
```

It needs no other packages, and runs where there is a `fetch`: Node.js from version 20.3, Bun, Deno and Workers. Only
`session.transport()` needs Node.js or Bun.
