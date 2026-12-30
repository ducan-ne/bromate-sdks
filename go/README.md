# Bromate for Go

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace, from your own programs: with the logins they have
there, while they watch, and with their help where a program gets stuck.

```sh
go get bromate.co/go
```

```go
import (
	bromate "bromate.co/go"
	"github.com/chromedp/chromedp"
	"github.com/chromedp/chromedp/remote"
)

func checkPrices(ctx context.Context, browserID string) error {
	client, err := bromate.NewClient() // The key is in BROMATE_API_KEY
	if err != nil {
		return err
	}
	session, err := client.Sessions.Create(ctx, bromate.NewSession{BrowserID: browserID, Title: "Checking prices"})
	if err != nil {
		return err
	}
	defer session.End(ctx)

	browser, disconnect := remote.NewAllocator(ctx, session.CDPURL)
	defer disconnect()
	page, closePage := chromedp.NewContext(browser)
	defer closePage()
	return chromedp.Do(page, chromedp.Navigate("https://example.com"))
}
```

`defer session.End(ctx)` ends the session however the function returns. It does so too when `ctx` is over by then, as after Ctrl+C or a
deadline: it has ten seconds more. A session that is over already is no error. `os.Exit` and `log.Fatal` skip what is deferred, so call them
outside of the function that has the session.

You make a key under “Who has access” in Bromate, where you also choose which browsers it is for and what it may do there.

[`examples/checking-prices`](examples/checking-prices) is a whole program. It uses [chromedp](https://github.com/chromedp/chromedp), which
connects to `session.CDPURL` as it is. [Playwright for Go](https://github.com/playwright-community/playwright-go) can too, with
`ConnectOverCDP()`, once its driver is installed.

## Reading a page

To know what a page says, you need no session:

```go
page, err := client.Scrape(ctx, bromate.NewScrape{
	URL:     "https://example.com",
	Formats: []bromate.ScrapeFormat{bromate.ScrapeFormatMarkdown, bromate.ScrapeFormatLinks},
})
if err != nil {
	return err
}
fmt.Println(page.Title, page.Markdown)
```

It opens in the browser of a person, with their logins, and closes again. Give a `BrowserID` when more than one is online. If
the page can't be read, the error is a `*PageNotReadError`, whose `Reason` says why.

## Sites

For sites such as Gmail, Slack and GitHub, there are [functions](https://bromate.co/docs/reference/site-functions). The browser asks the
site as its own pages do, with the login of the person who uses it. What a function answers with is JSON, for a type of yours:

```go
found, err := client.Sites.Call(ctx, "gmail", "search", bromate.NewSiteCall{
	Args: []any{"from:ana is:unread", map[string]any{"limit": 10}},
})
if err != nil {
	return err
}
var mail struct {
	Threads []struct{ Date, Subject string }
}
if err := json.Unmarshal(found.Result, &mail); err != nil {
	return err
}
```

With a key that has to ask first, sending fails with a `*NeedsConfirmationError`. Ask a person, and make the same call with
`Confirmed: bromate.Ptr(true)`. After a `*MaybeSentError` or a `*ConnectionError`, look on the site before you send again: the module never
does that by itself.

## Sharing files with an agent

A session has files of its own, which the scripts of an agent work on. The agent needs the same key, and the session's id as the name of
its session:

```go
if err := session.Files.Write(ctx, "/in/shoes.csv", shoes); err != nil {
	return err
}
// The agent works in the session.
cheapest, err := session.Files.Read(ctx, "/cheapest.csv")
if err != nil {
	return err
}
```

Both are a `[]byte`. There are also `List` and `Remove`. They are there while the session is open, up to 1 GB each. A file that
isn't there is a `*FileNotFoundError`.

A large file doesn't have to be in memory. `WriteFrom` reads it while it is sent, all of it from its beginning:

```go
film, err := os.Open("film.mp4")
if err != nil {
	return err
}
defer film.Close()
if err := session.Files.WriteFrom(ctx, "/film.mp4", film); err != nil {
	return err
}
```

What is larger than 25 MB goes in parts, one after another, and a part that fails is sent again. For somebody else to send the file, such as
a person on a page of yours, `CreateUpload` makes the addresses for that, which need no key.

## Lists

```go
browsers, err := client.Browsers.List(ctx)
if err != nil {
	return err
}
for _, browser := range browsers.Data {
	fmt.Println(browser.Name, browser.Online)
}
```

## What is left out, and null

An optional field you leave empty isn't sent. In what comes back, `""` is what the API has as null: `browser.Shared` is empty when nobody else has the
browser.

Where 0 or false says something else than leaving a field out, it takes a pointer: `OnlyMainContent: bromate.Ptr(false)`.

`Shared` can also be set to null, which isn't the same as leaving it out. So it takes a `Value` or `Null`:

```go
// Another name. Who has the browser stays as it is.
browser, err = browser.Update(ctx, bromate.BrowserUpdate{Name: "Office laptop"})

// The others in the workspace may watch.
browser, err = browser.Update(ctx, bromate.BrowserUpdate{Shared: bromate.Value(bromate.BrowserSharedView)})

// It is its owner's alone.
browser, err = browser.Update(ctx, bromate.BrowserUpdate{Shared: bromate.Null[bromate.BrowserShared]()})
```

## Asking a person

```go
handoff, err := session.Handoffs.Create(ctx, bromate.NewHandoff{Message: "Sign in to the shop"})
if err != nil {
	return err
}
handoff, err = handoff.Wait(ctx)
if err != nil {
	return err
}
if handoff.Status != bromate.HandoffStatusDone {
	return fmt.Errorf("nobody signed in: %s", cmp.Or(handoff.Reason, string(handoff.Status)))
}
```

The members of the workspace are asked in the page the program used last. Stay connected while you wait. Nobody has to answer: after ten
minutes the `Status` is `expired`.

## Errors

What the API answers with is an `*APIError`, with its `StatusCode`, and each error it documents has a type:

```go
session, err := client.Sessions.Create(ctx, bromate.NewSession{BrowserID: browserID})
var offline *bromate.BrowserOfflineError
if errors.As(err, &offline) {
	fmt.Println("Try again when the browser is open.")
}
```

`errors.As` finds the `*APIError` in each of these too. A `*ConnectionError` is returned when Bromate can't be reached, and its `Timeout()` is
true when it didn't answer in time. When `ctx` is over, `errors.Is` finds `context.Canceled` or `context.DeadlineExceeded`.

A request that fails is sent again twice, after half a second and a second, when the connection was lost or the API had an error of its own.
One that starts something is only sent again when the API was too busy to look at it, so nothing is started twice.

## Options

`bromate.NewClient(bromate.WithTimeout(10*time.Second), bromate.WithMaxRetries(5))`

| Option           | By default                                              | What                                                             |
| ---------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| `WithAPIKey`     | `BROMATE_API_KEY`                                       | The key                                                          |
| `WithBaseURL`    | `BROMATE_BASE_URL`, or else `https://api.bromate.co`    | Where the API is                                                 |
| `WithTimeout`    | `time.Minute`, and ten for files and functions of sites | How long one try of a request may take                           |
| `WithMaxRetries` | `2`                                                     | How often a request that failed is sent again                    |
| `WithHeader`     |                                                         | Sent with every request. Give it more than once for more headers |
| `WithHTTPClient` | `http.DefaultClient`                                    | An `*http.Client`, for a proxy or certificates of your own       |

How long a call may take with all of its tries is up to its `ctx`.

It needs Go 1.24 or later, and no other modules. chromedp needs Go 1.25.
