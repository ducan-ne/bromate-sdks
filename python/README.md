# Bromate for Python

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace, from your own programs: with the logins they have
there, while they watch, and with their help where a program gets stuck.

```sh
pip install bromate-sdk
```

```python
from bromate import Bromate
from playwright.sync_api import sync_playwright

bromate = Bromate()  # The key is in BROMATE_API_KEY

online = next(browser for browser in bromate.browsers.list() if browser.online)

with (
    bromate.sessions.create(browser_id=online.id, title="Checking prices") as session,
    sync_playwright() as playwright,
):
    browser = playwright.chromium.connect_over_cdp(session.cdp_url)
    page = browser.contexts[0].new_page()
    page.goto("https://example.com")
```

`with` ends the session at the end of the block, also when something in it fails. Without it, call `session.end()`.

You make a key under “Who has access” in Bromate, where you also choose which browsers it is for and what it may do there.

## With `async`

`AsyncBromate` has the same, and every call is awaited:

```python
from bromate import AsyncBromate
from playwright.async_api import async_playwright


async def check_prices(browser_id: str) -> None:
    async with (
        AsyncBromate() as bromate,
        await bromate.sessions.create(browser_id=browser_id) as session,
        async_playwright() as playwright,
    ):
        browser = await playwright.chromium.connect_over_cdp(session.cdp_url)
        page = await browser.contexts[0].new_page()
        await page.goto("https://example.com")
```

It runs on asyncio and on Trio.

## Reading a page

To know what a page says, you need no session:

```python
page = bromate.scrape(url="https://example.com", formats=["markdown", "links"])
print(page.title, page.markdown)
```

It opens in the browser of a person, with their logins, and closes again. Give a `browser_id` when more than one is online. If
the page can't be read, it raises a `PageNotReadError`, whose `body["reason"]` says why.

Its `timeout` is the API's, in milliseconds. How many seconds the call may take is `request_timeout` here.

## Sites

For sites such as Gmail, Slack and GitHub, there are [functions](https://bromate.co/docs/reference/site-functions). The browser asks the
site as its own pages do, with the login of the person who uses it:

```python
found = bromate.sites.call("gmail", "search", args=["from:ana is:unread", {"limit": 10}])
for thread in found.result["threads"]:
    print(thread["date"], thread["subject"])
```

With a key that has to ask first, sending raises a `NeedsConfirmationError`. Ask a person, and make the same call with `confirmed=True`. After
a `MaybeSentError`, a `BromateConnectionError` or a `BromateTimeoutError`, look on the site before you send again: the SDK never does that by
itself.

## Sharing files with an agent

A session has files of its own, which the scripts of an agent work on. The agent needs the same key, and the session's id as the name of
its session:

```python
session.files.write("/in/shoes.csv", Path("shoes.csv").read_bytes())  # Or a text
# The agent works in the session.
data = session.files.read("/cheapest.csv")
```

There are also `list()` and `remove()`. They are there while the session is open, up to 1 GB each. A file that isn't there
is a `BromateFileNotFoundError`, as `FileNotFoundError` is Python's own.

A large file doesn't have to be in memory. Open it, and it is read while it is sent, all of it from its beginning:

```python
with open("film.mp4", "rb") as film:
    session.files.write("/film.mp4", film)
```

What is larger than 25 MB goes in parts, one after another, and a part that fails is sent again. For somebody else to send the file, such as
a person on a page of yours, `session.files.create_upload(path=…, size=…)` makes the addresses for that, which need no key.

## Asking a person

```python
handoff = session.handoffs.create(message="Sign in to the shop").wait()
if handoff.status != "done":
    raise RuntimeError(f"Nobody signed in: {handoff.reason or handoff.status}")
```

The members of the workspace are asked in the page the program used last. Stay connected while you wait. Nobody has to answer: after ten
minutes the `status` is `expired`. Playwright's own connection needs nothing from you while `wait()` blocks.

## Errors

Everything the SDK raises is a `BromateError`. What the API answers with is an `ApiError`, with its `status`, and each error it documents
has a class:

```python
from bromate import BrowserOfflineError

try:
    session = bromate.sessions.create(browser_id=browser_id)
except BrowserOfflineError:
    print("Try again when the browser is open.")
```

`BromateConnectionError` is raised when Bromate can't be reached, and `BromateTimeoutError`, which is one too, when it doesn't answer in
time.

A request that fails is sent again twice, after half a second and a second, when the connection was lost or the API had an error of its own.
One that starts something is only sent again when the API was too busy to look at it, so nothing is started twice.

## Options

| Option        | By default                                           | What                                                                 |
| ------------- | ---------------------------------------------------- | -------------------------------------------------------------------- |
| `api_key`     | `BROMATE_API_KEY`                                    | The key                                                              |
| `base_url`    | `BROMATE_BASE_URL`, or else `https://api.bromate.co` | Where the API is                                                     |
| `timeout`     | `60`, and `600` for functions of sites               | How many seconds Bromate may take to answer. Each call takes one too |
| `max_retries` | `2`                                                  | How often a request that failed is sent again                        |
| `headers`     |                                                      | Sent with every request                                              |
| `http_client` | A new one                                            | An `httpx.Client`, for a proxy or certificates of your own           |

It needs Python 3.11 or later.
