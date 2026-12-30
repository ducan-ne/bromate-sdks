//go:build go1.25

package bromate_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/url"
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	bromate "bromate.co/go"
)

func TestObjectsDoWhatCanBeDoneWithThem(t *testing.T) {
	client, s := connect(t,
		answer(200, `{"data":[`+aBrowser+`]}`),
		answer(200, strings.Replace(aBrowser, `"shared":null`, `"shared":"new","more":1`, 1)),
		answer(200, aBrowser),
		answer(200, aBrowser),
		answer(204, ""),
	)
	browsers, err := client.Browsers.List(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	browser := browsers.Data[0]
	if browser.Shared != "" || !browser.CreatedAt.Equal(time.Date(2026, 12, 24, 9, 0, 0, 0, time.UTC)) {
		t.Errorf("%+v", browser)
	}
	// Nobody else has it any more, which isn't the same as saying nothing about it.
	for _, body := range []bromate.BrowserUpdate{
		{Name: "Laptop"},
		{Shared: bromate.Value(bromate.BrowserSharedView)},
		{Shared: bromate.Null[bromate.BrowserShared]()},
	} {
		if browser, err = browser.Update(t.Context(), body); err != nil {
			t.Fatal(err)
		}
	}
	if err := browser.Remove(t.Context()); err != nil {
		t.Fatal(err)
	}
	if bodies := s.bodies[1:4]; !slices.Equal(bodies, []string{`{"name":"Laptop"}`, `{"shared":"view"}`, `{"shared":null}`}) {
		t.Error(bodies)
	}
	if last := s.calls[4]; last != "DELETE https://api.test/v1/browsers/browser-1" {
		t.Error(last)
	}
}

func TestSecretsAreNotPrinted(t *testing.T) {
	client, _ := connect(t, answer(200, aSession))
	session, err := client.Sessions.Get(t.Context(), "session-1")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasSuffix(session.CDPURL, "token=secret") {
		t.Error(session.CDPURL)
	}
	var logs bytes.Buffer
	slog.New(slog.NewJSONHandler(&logs, nil)).Info("Started", "session", session)
	slog.New(slog.NewTextHandler(&logs, nil)).Info("Started", "session", *session)
	printed := fmt.Sprintf("%v %+v %#v %s", session, *session, session, []*bromate.Session{session})
	for _, text := range []string{logs.String(), printed} {
		if strings.Contains(text, "secret") || !strings.Contains(text, "session-1") {
			t.Error(text)
		}
	}
}

func TestASessionEndsWithItsFunction(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		client, s := connect(t, answer(200, aSession), lost, answer(204, ""), answer(404, isOver), late)
		ctx, cancel := context.WithCancel(t.Context())
		session, err := client.Sessions.Create(ctx, bromate.NewSession{BrowserID: "browser-1"})
		if err != nil {
			t.Fatal(err)
		}
		// Ctrl+C is often why the function returns.
		cancel()
		if err := session.End(ctx); err != nil {
			t.Error(err)
		}
		// It is over already.
		if err := session.End(ctx); err != nil {
			t.Error(err)
		}
		if !slices.Equal(s.calls[1:], slices.Repeat([]string{"DELETE https://api.test/v1/sessions/session-1"}, 3)) {
			t.Error(s.calls)
		}
		// It doesn't hold up the program for long.
		start := time.Now()
		if err := session.End(ctx); err == nil || time.Since(start) != 10*time.Second {
			t.Error(err, time.Since(start))
		}
	})
}

func TestTheClientItselfReadsAPage(t *testing.T) {
	client, s := connect(t,
		answer(200, `{"browserId":"browser-1","url":"https://example.com/","statusCode":404,"title":"Not here",`+
			`"description":null,"language":"en","links":[{"url":"https://example.com/home","text":"Home"}]}`),
		answer(422, `{"_tag":"PageNotRead","reason":"not_a_page","message":"It is a file."}`))
	page, err := client.Scrape(t.Context(), bromate.NewScrape{
		URL:             "https://example.com",
		Formats:         []bromate.ScrapeFormat{bromate.ScrapeFormatLinks, bromate.ScrapeFormatRawHTML},
		OnlyMainContent: bromate.Ptr(false),
		Timeout:         bromate.Ptr(5000),
	})
	if err != nil {
		t.Fatal(err)
	}
	links := []bromate.ScrapedLink{{URL: "https://example.com/home", Text: "Home"}}
	if *page.StatusCode != 404 || page.Description != "" || page.Markdown != "" || !slices.Equal(page.Links, links) {
		t.Errorf("%+v", page)
	}
	_, err = client.Scrape(t.Context(), bromate.NewScrape{URL: "https://example.com/a.pdf"})
	var notRead *bromate.PageNotReadError
	if !errors.As(err, &notRead) || notRead.Reason != bromate.PageNotReadReasonNotAPage || notRead.StatusCode != 422 {
		t.Errorf("%#v", err)
	}
	if last := s.calls[1]; last != "POST https://api.test/v1/scrape" {
		t.Error(last)
	}
	if !slices.Equal(s.bodies, []string{
		`{"url":"https://example.com","formats":["links","rawHtml"],"onlyMainContent":false,"timeout":5000}`,
		`{"url":"https://example.com/a.pdf"}`,
	}) {
		t.Error(s.bodies)
	}
}

const called = `{"browserId":"browser-1","sessionId":"session-1","result":{"threads":[{"subject":"Lunch"}],"next":null}}`

func TestCallsFunctionsOfSites(t *testing.T) {
	client, s := connect(t, answer(200, called), answer(200, called))
	list := bromate.NewSiteCall{Args: []any{map[string]any{"limit": 10}}}
	listed, err := client.Sites.Call(t.Context(), "gmail", "list", list)
	if err != nil {
		t.Fatal(err)
	}
	var found struct{ Threads []struct{ Subject string } }
	if err := json.Unmarshal(listed.Result, &found); err != nil || found.Threads[0].Subject != "Lunch" {
		t.Error(err, found)
	}
	if listed.SessionID != "session-1" {
		t.Error(listed.SessionID)
	}
	send := bromate.NewSiteCall{Args: []any{"18c2f0"}, BrowserID: "browser-1", Confirmed: bromate.Ptr(true)}
	if _, err := client.Sites.Call(t.Context(), "gmail", "sendReply", send); err != nil {
		t.Error(err)
	}
	if last := s.calls[1]; last != "POST https://api.test/v1/sites/gmail/sendReply" {
		t.Error(last)
	}
	if !slices.Equal(s.bodies, []string{
		`{"args":[{"limit":10}]}`,
		`{"args":["18c2f0"],"browserId":"browser-1","confirmed":true}`,
	}) {
		t.Error(s.bodies)
	}
}

func TestSendsNothingTwice(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		send := bromate.NewSiteCall{Args: []any{map[string]any{"to": "ada@example.com"}}}
		failures := []reply{
			answer(422, `{"_tag":"MaybeSent","message":"Nobody knows whether it was sent."}`),
			answer(502, `{"_tag":"SiteFailed","message":"It broke."}`),
			answer(503, ""),
			lost,
			late,
		}
		// Who asks once more than there are replies fails the test.
		for _, failure := range failures {
			client, _ := connect(t, failure)
			if _, err := client.Sites.Call(t.Context(), "gmail", "send", send); err == nil {
				t.Error("it says that it worked")
			}
		}
		client, _ := connect(t, failures[0])
		var maybeSent *bromate.MaybeSentError
		if _, err := client.Sites.Call(t.Context(), "gmail", "send", send); !errors.As(err, &maybeSent) {
			t.Error(err)
		}
		// There was no room for it, so nothing was begun.
		busy, _ := connect(t, answer(429, "{}", retryAfter("3")), answer(200, called))
		if _, err := busy.Sites.Call(t.Context(), "gmail", "send", send); err != nil {
			t.Error(err)
		}
	})
}

// One that nobody would name so, with all that means something in an address.
const oddPath = "/Preise & Größe #1?/50%+ 名.csv"

func TestFilesGoToASessionAndComeBackAsTheyAre(t *testing.T) {
	// It isn't UTF-8.
	png := "\x89PNG\r\n\x00\xff"
	client, s := connect(t, answer(200, aSession), answer(503, "{}", retryAfter("0")), answer(204, ""), answer(204, ""),
		answer(200, png), answer(200, ""),
		answer(200, `{"data":[{"path":"/a.csv","size":8,"changedAt":"2026-12-24T09:00:00.000Z"}]}`), answer(204, ""))
	session, err := client.Sessions.Get(t.Context(), "session-1")
	if err != nil {
		t.Fatal(err)
	}
	if err := session.Files.Write(t.Context(), oddPath, []byte(png)); err != nil {
		t.Fatal(err)
	}
	if err := session.Files.Write(t.Context(), ".", nil); err != nil {
		t.Fatal(err)
	}
	if data, err := session.Files.Read(t.Context(), oddPath); err != nil || string(data) != png {
		t.Errorf("%q, %v", data, err)
	}
	if data, err := session.Files.Read(t.Context(), "/empty"); err != nil || data == nil || len(data) != 0 {
		t.Errorf("%q, %v", data, err)
	}
	files, err := session.Files.List(t.Context())
	if err != nil || len(files.Data) != 1 || files.Data[0].Path != "/a.csv" || files.Data[0].Size != 8 {
		t.Errorf("%+v, %v", files, err)
	}
	if err := session.Files.Remove(t.Context(), oddPath); err != nil {
		t.Error(err)
	}

	const content = "/v1/sessions/session-1/files/content"
	var asked [][3]string
	for _, call := range s.calls[1:] {
		method, address, _ := strings.Cut(call, " ")
		parsed, err := url.Parse(address)
		if err != nil {
			t.Fatal(err)
		}
		asked = append(asked, [3]string{method, parsed.Path, parsed.Query().Get("path")})
	}
	if !slices.Equal(asked, [][3]string{
		{"PUT", content, oddPath},
		{"PUT", content, oddPath},
		{"PUT", content, "."},
		{"GET", content, oddPath},
		{"GET", content, "/empty"},
		{"GET", "/v1/sessions/session-1/files", ""},
		{"DELETE", content, oddPath},
	}) {
		t.Error(asked)
	}
	if sent := s.bodies[1:4]; !slices.Equal(sent, []string{png, png, ""}) {
		t.Errorf("%q", sent)
	}
	for _, header := range s.headers[1:4] {
		if mediaType := header.Get("Content-Type"); mediaType != "application/octet-stream" {
			t.Error(mediaType)
		}
	}
}

func TestAFileThatCannotBeReadOrWritten(t *testing.T) {
	client, _ := connect(t,
		answer(404, `{"_tag":"FileNotFound","path":"/no.csv","message":"There is no /no.csv."}`),
		answer(422, `{"_tag":"FileRefused","path":"/downloads/a","reason":"read_only","message":"It stays."}`))
	data, err := client.Sessions.Files.Read(t.Context(), "session-1", "/no.csv")
	var missing *bromate.FileNotFoundError
	if data != nil || !errors.As(err, &missing) || missing.Path != "/no.csv" || missing.StatusCode != 404 {
		t.Errorf("%q, %#v", data, err)
	}
	err = client.Sessions.Files.Write(t.Context(), "session-1", "/downloads/a", []byte("a"))
	var refused *bromate.FileRefusedError
	if !errors.As(err, &refused) || refused.Reason != bromate.FileRefusedReasonReadOnly {
		t.Errorf("%#v", err)
	}
}

func TestWaitsForAHandoff(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		client, s := connect(t, answer(200, aSession), handoff("waiting", "null"), handoff("waiting", "null"),
			handoff("done", `"Signed in"`), handoff("waiting", "null"))
		session, err := client.Sessions.Get(t.Context(), "session-1")
		if err != nil {
			t.Fatal(err)
		}
		asked, err := session.Handoffs.Create(t.Context(), bromate.NewHandoff{Message: "Sign in"})
		if err != nil {
			t.Fatal(err)
		}
		start := time.Now()
		done, err := asked.Wait(t.Context())
		if err != nil || done.Status != bromate.HandoffStatusDone || done.Reason != "Signed in" {
			t.Fatal(done, err)
		}
		if waited := time.Since(start); waited != 2*time.Second {
			t.Error(waited)
		}
		if last := s.calls[3]; last != "GET https://api.test/v1/sessions/session-1/handoffs/handoff-1" {
			t.Error(last)
		}
		// It has nothing left to wait for.
		if again, err := done.Wait(t.Context()); again != done || err != nil {
			t.Error(again, err)
		}
		ctx, cancel := context.WithTimeout(t.Context(), time.Second)
		defer cancel()
		if _, err := asked.Wait(ctx); err == nil || time.Since(start) != 3*time.Second {
			t.Error(err)
		}
	})
}
