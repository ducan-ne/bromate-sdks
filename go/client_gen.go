// Code generated from Bromate's public API. DO NOT EDIT.

package bromate

import (
	"context"
)

const defaultBaseURL = "https://api.bromate.co"

// largestRequest is how many bytes one request takes. More of them go in parts.
const largestRequest = 25_000_000

// Client is the API of Bromate. Make one with [NewClient], and use it in as many goroutines as you
// like.
type Client struct {
	// The browsers of the people in your workspace, with their logins.
	Browsers *Browsers
	// A session is a program’s time in a browser. What it does there goes over CDPURL.
	Sessions *Sessions
	// Functions that are built in for the sites you are signed in to, such as "gmail.list".
	Sites *Sites

	connection *connection
}

func newClient(connection *connection) *Client {
	return &Client{
		Browsers:   &Browsers{connection: connection},
		Sessions:   &Sessions{Downloads: &SessionsDownloads{connection: connection}, Files: &SessionsFiles{connection: connection}, Handoffs: &SessionsHandoffs{connection: connection}, Tables: &SessionsTables{connection: connection}, connection: connection},
		Sites:      &Sites{connection: connection},
		connection: connection,
	}
}

// Scrape reads a page.
//
// Opens the page in a tab of its own, reads it as the person sees it who uses the browser, with
// their logins, and closes the tab. While it goes on it counts as one of the key’s sessions.
//
// Its errors, besides those of every request:
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [PagesNotAllowedError]: This key only calls functions of sites, and doesn’t work in pages.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
//   - [BrowserNeededError]: No browser was given, and there isn’t exactly one online that this key
//     may use.
//   - [BrowserIsPrivateError]: The browser is private, so only devices that were let in at the
//     browser can work in it.
//   - [BrowserOfflineError]: The browser isn’t connected to Bromate now.
//   - [PageNotReadError]: The browser couldn’t read the page. Reason says why.
//   - [TooManySessionsError]: This key has as many sessions open as it may.
func (c *Client) Scrape(ctx context.Context, body NewScrape) (*ScrapedPage, error) {
	answer := new(ScrapedPage)
	err := c.connection.send(ctx, request{method: "POST", path: "/v1/scrape", body: body}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}
