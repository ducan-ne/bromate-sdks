// Package bromate works in the browsers of the people in your Bromate workspace, from your own
// programs: with the logins they have there, while they watch, and with their help where a program
// gets stuck.
//
//	client, err := bromate.NewClient() // The key is in BROMATE_API_KEY
//	if err != nil {
//		return err
//	}
//	session, err := client.Sessions.Create(ctx, bromate.NewSession{BrowserID: browserID})
//	if err != nil {
//		return err
//	}
//	defer session.End(ctx)
//
// Then connect to the CDPURL of the session with chromedp or Playwright.
package bromate

import (
	"cmp"
	"errors"
	"net/http"
	"os"
	"strings"
	"time"
)

// Option changes how a [Client] does something.
type Option func(*connection)

// WithAPIKey gives the key, from “Who has access” in Bromate. It is BROMATE_API_KEY in the environment
// by default.
func WithAPIKey(key string) Option {
	return func(c *connection) { c.apiKey = key }
}

// WithBaseURL says where the API is. It is BROMATE_BASE_URL in the environment by default, and else
// https://api.bromate.co.
func WithBaseURL(url string) Option {
	return func(c *connection) { c.baseURL = url }
}

// WithTimeout says how long one try of a request may take. By default it is ten minutes for the
// content of files and for functions of sites, and a minute for everything else. How long all of the
// tries take is up to the ctx of the call.
func WithTimeout(timeout time.Duration) Option {
	return func(c *connection) { c.timeout = timeout }
}

// WithMaxRetries says how often a request that failed is sent again when that may help. It is twice by
// default.
func WithMaxRetries(retries int) Option {
	return func(c *connection) { c.maxRetries = retries }
}

// WithHeader sends a header with every request.
func WithHeader(name, value string) Option {
	return func(c *connection) { c.headers.Set(name, value) }
}

// WithHTTPClient gives what sends the requests, for a proxy or certificates of your own. It is
// [http.DefaultClient] by default.
func WithHTTPClient(client *http.Client) Option {
	return func(c *connection) { c.http = client }
}

// NewClient makes a [Client]. It sends nothing yet, and fails when there is no key.
func NewClient(options ...Option) (*Client, error) {
	c := &connection{
		maxRetries: 2,
		headers:    http.Header{},
		http:       http.DefaultClient,
	}
	for _, option := range options {
		option(c)
	}
	c.apiKey = cmp.Or(c.apiKey, os.Getenv("BROMATE_API_KEY"))
	if c.apiKey == "" {
		return nil, errors.New("bromate: there is no API key: make one under “Who has access” in Bromate, " +
			"and give it with WithAPIKey or in BROMATE_API_KEY")
	}
	c.baseURL = strings.TrimRight(cmp.Or(c.baseURL, os.Getenv("BROMATE_BASE_URL"), defaultBaseURL), "/")
	return newClient(c), nil
}
