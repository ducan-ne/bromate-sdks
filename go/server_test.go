//go:build go1.25

package bromate_test

import (
	"io"
	"maps"
	"net/http"
	"strings"
	"testing"

	bromate "bromate.co/go"
)

// reply answers a request, or fails as a lost connection does.
type reply func(*http.Request) (*http.Response, error)

// server is Bromate as it answers: with each reply in turn. It is an error to ask for more.
type server struct {
	t       *testing.T
	replies []reply
	calls   []string
	bodies  []string
	headers []http.Header
}

func (s *server) RoundTrip(r *http.Request) (*http.Response, error) {
	s.calls = append(s.calls, r.Method+" "+r.URL.String())
	s.headers = append(s.headers, r.Header)
	body, err := io.ReadAll(r.Body)
	if err != nil {
		return nil, err
	}
	s.bodies = append(s.bodies, string(body))
	if len(s.replies) == 0 {
		s.t.Errorf("nobody expected %s", s.calls[len(s.calls)-1])
		return nil, io.ErrUnexpectedEOF
	}
	next := s.replies[0]
	s.replies = s.replies[1:]
	return next(r)
}

func connect(t *testing.T, replies ...reply) (*bromate.Client, *server) {
	t.Helper()
	s := &server{t: t, replies: replies}
	client, err := bromate.NewClient(
		bromate.WithAPIKey("bromate_test"),
		bromate.WithBaseURL("https://api.test"),
		bromate.WithHTTPClient(&http.Client{Transport: s}),
	)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if len(s.replies) > 0 {
			t.Errorf("%d replies nobody asked for", len(s.replies))
		}
	})
	return client, s
}

func answer(status int, body string, headers ...http.Header) reply {
	return func(r *http.Request) (*http.Response, error) {
		// As the network does.
		if err := r.Context().Err(); err != nil {
			return nil, err
		}
		header := http.Header{}
		for _, more := range headers {
			maps.Copy(header, more)
		}
		return &http.Response{StatusCode: status, Header: header, Body: io.NopCloser(strings.NewReader(body)), Request: r}, nil
	}
}

func lost(*http.Request) (*http.Response, error) { return nil, io.ErrUnexpectedEOF }

// late answers only when nobody waits any more.
func late(r *http.Request) (*http.Response, error) {
	<-r.Context().Done()
	return nil, r.Context().Err()
}

func handoff(status, reason string) reply {
	return answer(200, `{"id":"handoff-1","status":"`+status+`","reason":`+reason+`}`)
}

func retryAfter(seconds string) http.Header { return http.Header{"Retry-After": {seconds}} }

const (
	aBrowser = `{"id":"browser-1","ownerId":"user-1","name":"Work laptop","shared":null,"online":true,"private":false,` +
		`"createdAt":"2026-12-24T09:00:00.000Z","updatedAt":"2026-12-24T09:00:00.000Z","access":"manage"}`
	aSession = `{"id":"session-1","browserId":"browser-1","title":"Checking prices","connected":false,` +
		`"createdAt":"2026-12-24T09:00:00.000Z","cdpUrl":"wss://api.test/v1/sessions/session-1/cdp?token=secret",` +
		`"viewerUrl":"https://test/browsers/browser-1"}`
	isOver = `{"_tag":"SessionNotFound","id":"session-1","message":"It is over."}`
)
