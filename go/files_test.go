//go:build go1.25

package bromate_test

import (
	"bytes"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	bromate "bromate.co/go"
)

const (
	// What one request takes.
	most       = 25_000_000
	uploads    = "POST https://api.test/v1/sessions/session-1/files/uploads"
	theContent = "PUT https://api.test/v1/sessions/session-1/files/content?path=%2Ffilm.mp4"
)

// film is a byte larger than one request takes. No two parts of it are the same.
func film() string {
	data := make([]byte, most+1)
	for i := range data {
		data[i] = byte(i % 251)
	}
	return string(data)
}

func partAt(number int) string { return fmt.Sprintf("https://files.test/film/%d?token=signed", number) }

func uploadIn(parts, partSize int) reply {
	urls := make([]string, parts)
	for i := range urls {
		urls[i] = `"` + partAt(i+1) + `"`
	}
	return answer(200, fmt.Sprintf(`{"partSize":%d,"urls":[%s]}`, partSize, strings.Join(urls, ",")))
}

func plain(status int, text string) reply {
	return answer(status, text, http.Header{"Content-Type": {"text/plain; charset=utf-8"}})
}

func TestWhatIsTooLargeForARequestGoesInParts(t *testing.T) {
	busy, done := answer(503, "{}", retryAfter("0")), answer(204, "")
	client, s := connect(t, busy, uploadIn(3, 10_000_000), done, busy, done, done)
	data := film()
	if err := client.Sessions.Files.Write(t.Context(), "session-1", "/film.mp4", []byte(data)); err != nil {
		t.Fatal(err)
	}
	// Making the upload twice does no harm.
	if !slices.Equal(s.calls, []string{
		uploads, uploads, "PUT " + partAt(1), "PUT " + partAt(2), "PUT " + partAt(2), "PUT " + partAt(3),
	}) {
		t.Error(s.calls)
	}
	if body := s.bodies[1]; body != `{"path":"/film.mp4","size":25000001}` {
		t.Error(body)
	}
	for _, header := range s.headers[2:] {
		if _, isThere := header["Authorization"]; isThere {
			t.Error("a part has the key")
		}
	}
	if len(s.bodies[2]) != 10_000_000 || s.bodies[3] != s.bodies[4] || s.bodies[2]+s.bodies[4]+s.bodies[5] != data {
		t.Error("the parts aren't the file")
	}
}

func TestAFileFromTheDiskGoesAsAWhole(t *testing.T) {
	data := film()
	path := filepath.Join(t.TempDir(), "film.mp4")
	if err := os.WriteFile(path, []byte(data), 0o600); err != nil {
		t.Fatal(err)
	}
	file, err := os.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer file.Close()
	// Whoever looked at how it begins doesn't lose that.
	if _, err := file.Read(make([]byte, 12)); err != nil {
		t.Fatal(err)
	}
	client, s := connect(t, answer(200, aSession), uploadIn(2, 20_000_000), answer(204, ""),
		answer(503, "", retryAfter("0")), answer(204, ""), answer(204, ""))
	session, err := client.Sessions.Get(t.Context(), "session-1")
	if err != nil {
		t.Fatal(err)
	}
	if err := session.Files.WriteFrom(t.Context(), "/film.mp4", file); err != nil {
		t.Fatal(err)
	}
	if s.bodies[3] != s.bodies[4] || s.bodies[2]+s.bodies[4] != data {
		t.Error("the parts aren't the file")
	}
	if err := session.Files.WriteFrom(t.Context(), "/film.mp4", strings.NewReader("short")); err != nil {
		t.Fatal(err)
	}
	if s.calls[5] != theContent || s.bodies[5] != "short" {
		t.Error(s.calls[5], s.bodies[5])
	}
	file.Close()
	if err := session.Files.WriteFrom(t.Context(), "/film.mp4", file); !errors.Is(err, os.ErrClosed) {
		t.Error(err)
	}
}

func TestWhatOneRequestTakesGoesInOne(t *testing.T) {
	client, s := connect(t, answer(204, ""))
	if err := client.Sessions.Files.Write(t.Context(), "session-1", "/film.mp4", make([]byte, most)); err != nil {
		t.Fatal(err)
	}
	if s.calls[0] != theContent || len(s.bodies[0]) != most {
		t.Error(s.calls, len(s.bodies[0]))
	}
	if key := s.headers[0].Get("Authorization"); key != "Bearer bromate_test" {
		t.Error(key)
	}
}

func TestAPartOrAnUploadThatIsRefusedSaysWhy(t *testing.T) {
	data := []byte(film())
	client, _ := connect(t, uploadIn(3, 10_000_000), answer(204, ""), plain(403, "This link is not valid any more."),
		answer(422, `{"_tag":"FileRefused","path":"/film.mp4","reason":"no_room","message":"It is full."}`))
	err := client.Sessions.Files.Write(t.Context(), "session-1", "/film.mp4", data)
	var problem *bromate.APIError
	if !errors.As(err, &problem) || problem.StatusCode != 403 || err.Error() != "bromate: This link is not valid any more." {
		t.Errorf("%#v", err)
	}
	err = client.Sessions.Files.Write(t.Context(), "session-1", "/film.mp4", data)
	var refused *bromate.FileRefusedError
	if !errors.As(err, &refused) || refused.Path != "/film.mp4" {
		t.Errorf("%#v", err)
	}
}

func TestAnUploadCanBeGivenToSomebodyElse(t *testing.T) {
	client, _ := connect(t, uploadIn(1, 100_000_000))
	upload, err := client.Sessions.Files.CreateUpload(t.Context(), "session-1", bromate.NewUpload{Path: "/film.mp4", Size: 3})
	if err != nil {
		t.Fatal(err)
	}
	if upload.PartSize != 100_000_000 || !slices.Equal(upload.URLs, []string{partAt(1)}) {
		t.Error(upload.PartSize, upload.URLs)
	}
	// Whoever reads the logs can't put anything there.
	var logs bytes.Buffer
	slog.New(slog.NewJSONHandler(&logs, nil)).Info("Made", "upload", upload)
	printed := fmt.Sprintf("%v %+v %#v", upload, *upload, upload)
	if strings.Contains(logs.String()+printed, "signed") {
		t.Error(logs.String(), printed)
	}
}

func TestFilesAndFunctionsOfSitesHaveTenMinutes(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		// Each tells how long it waits for an answer that doesn't come.
		waitedBy := func(options ...bromate.Option) (waited []time.Duration) {
			s := &server{t: t, replies: []reply{late, late, late, late}}
			options = append(options, bromate.WithAPIKey("bromate_test"), bromate.WithMaxRetries(0),
				bromate.WithHTTPClient(&http.Client{Transport: s}))
			client, err := bromate.NewClient(options...)
			if err != nil {
				t.Fatal(err)
			}
			files := client.Sessions.Files
			for _, call := range []func() error{
				func() error { _, err := files.List(t.Context(), "session-1"); return err },
				func() error { _, err := files.Read(t.Context(), "session-1", "/a"); return err },
				func() error { return files.Write(t.Context(), "session-1", "/a", nil) },
				func() error {
					_, err := client.Sites.Call(t.Context(), "gmail", "accounts", bromate.NewSiteCall{})
					return err
				},
			} {
				start := time.Now()
				var failed *bromate.ConnectionError
				if err := call(); !errors.As(err, &failed) || !failed.Timeout() {
					t.Error(err)
				}
				waited = append(waited, time.Since(start))
			}
			return waited
		}
		long := 10 * time.Minute
		if waited := waitedBy(); !slices.Equal(waited, []time.Duration{time.Minute, long, long, long}) {
			t.Error(waited)
		}
		short := 5 * time.Second
		if waited := waitedBy(bromate.WithTimeout(short)); !slices.Equal(waited, slices.Repeat([]time.Duration{short}, 4)) {
			t.Error(waited)
		}
	})
}

func TestRowsGoToATable(t *testing.T) {
	client, server := connect(t,
		answer(200, `{"added":1,"updated":0}`),
		answer(200, `{"added":0,"updated":1}`),
		answer(200, `{"rows":[{"shop":"Clogs","price":"12"}],"more":true}`),
	)
	tables, path := client.Sessions.Tables, "/workspace/prices.csv"
	rows := []map[string]any{{"note": nil, "price": 12, "shop": "Clogs"}}
	added, err := tables.Append(t.Context(), "session-1", bromate.NewRows{Path: path, Rows: rows})
	if err != nil || added.Added != 1 {
		t.Fatal(added, err)
	}
	changed, err := tables.Upsert(t.Context(), "session-1", bromate.UpsertedRows{Path: path, Key: []string{"shop"}, Rows: rows})
	if err != nil || changed.Updated != 1 {
		t.Fatal(changed, err)
	}
	found, err := tables.Rows(t.Context(), "session-1", bromate.AskedRows{Path: path, Where: map[string]any{"price": 12}})
	if err != nil || !found.More || len(found.Rows) != 1 || found.Rows[0]["price"] != "12" {
		t.Fatal(found, err)
	}
	const url = "https://api.test/v1/sessions/session-1/tables"
	if want := []string{"POST " + url + "/rows", "PUT " + url + "/rows", "POST " + url + "/query"}; !slices.Equal(server.calls, want) {
		t.Error(server.calls)
	}
	want := []string{
		`{"path":"/workspace/prices.csv","rows":[{"note":null,"price":12,"shop":"Clogs"}]}`,
		`{"path":"/workspace/prices.csv","key":["shop"],"rows":[{"note":null,"price":12,"shop":"Clogs"}]}`,
		`{"path":"/workspace/prices.csv","where":{"price":12}}`,
	}
	if !slices.Equal(server.bodies, want) {
		t.Error(server.bodies)
	}
}
