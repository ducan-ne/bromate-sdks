//go:build go1.25

package bromate_test

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	bromate "bromate.co/go"
)

func TestKeyAndAddressComeFromTheEnvironment(t *testing.T) {
	t.Setenv("BROMATE_API_KEY", "")
	t.Setenv("BROMATE_BASE_URL", "")
	_, err := bromate.NewClient()
	if err == nil || !strings.Contains(err.Error(), "make one under “Who has access”") {
		t.Errorf("without a key: %v", err)
	}
	t.Setenv("BROMATE_API_KEY", "from-environment")
	t.Setenv("BROMATE_BASE_URL", "https://environment.test/")
	s := &server{t: t, replies: []reply{answer(200, `{"data":[]}`)}}
	client, err := bromate.NewClient(
		bromate.WithHTTPClient(&http.Client{Transport: s}), bromate.WithHeader("X-Team", "prices"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := client.Browsers.List(t.Context()); err != nil {
		t.Fatal(err)
	}
	if s.calls[0] != "GET https://environment.test/v1/browsers" {
		t.Error(s.calls[0])
	}
	if h := s.headers[0]; h.Get("Authorization") != "Bearer from-environment" || h.Get("X-Team") != "prices" {
		t.Error(h)
	}
}

func TestAnIDLeadsNowhereElse(t *testing.T) {
	client, s := connect(t, answer(200, aBrowser))
	if _, err := client.Browsers.Get(t.Context(), "a/b?c"); err != nil {
		t.Fatal(err)
	}
	if s.calls[0] != "GET https://api.test/v1/browsers/a%2Fb%3Fc" {
		t.Error(s.calls[0])
	}
	for _, id := range []string{"", ".", ".."} {
		if err := client.Sessions.End(t.Context(), id); err == nil || !strings.Contains(err.Error(), "is no id") {
			t.Errorf("%q: %v", id, err)
		}
	}
}

func TestErrorsHaveTheTypeTheAPIHasForThem(t *testing.T) {
	body := `{"_tag":"NotAllowed","needs":"manage","message":"You may not rename it."}`
	client, _ := connect(t, answer(403, body))
	_, err := client.Browsers.Update(t.Context(), "browser-1", bromate.BrowserUpdate{Name: "Laptop"})
	var refused *bromate.NotAllowedError
	if !errors.As(err, &refused) || refused.Needs != bromate.BrowserAccessManage {
		t.Fatalf("%#v", err)
	}
	var problem *bromate.APIError
	if !errors.As(err, &problem) || problem.StatusCode != 403 || string(problem.Body) != body {
		t.Errorf("%#v", problem)
	}
	if err.Error() != "bromate: You may not rename it." {
		t.Error(err)
	}
}

func TestErrorsItDoesNotKnow(t *testing.T) {
	for _, each := range []struct {
		status        int
		body, message string
	}{
		{418, `{"_tag":"New","message":"New"}`, "bromate: New"},
		{404, "<h1>Not here</h1>", "bromate: the answer has status 404"},
		{400, "", "bromate: the answer has status 400"},
	} {
		client, _ := connect(t, answer(each.status, each.body))
		_, err := client.Browsers.List(t.Context())
		problem, isAPIError := err.(*bromate.APIError)
		if !isAPIError || problem.StatusCode != each.status || string(problem.Body) != each.body || err.Error() != each.message {
			t.Errorf("%d: %#v", each.status, err)
		}
	}
}

func TestSomethingElseThanTheAPIAnswers(t *testing.T) {
	client, _ := connect(t, answer(200, "<h1>Welcome</h1>"), answer(200, "<h1>Welcome</h1>"))
	_, listing := client.Browsers.List(t.Context())
	removing := client.Browsers.Remove(t.Context(), "browser-1")
	for _, err := range []error{listing, removing} {
		if err == nil || !strings.Contains(err.Error(), "is it Bromate's API?") {
			t.Error(err)
		}
	}
}

// Time in a bubble of synctest goes by at once when everyone waits, so these see how long they waited.
func TestSendsAgainWhileThatMayHelp(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		start := time.Now()
		client, _ := connect(t, answer(503, `{"message":"Try later"}`), lost, answer(200, `{"data":[`+aBrowser+`]}`))
		browsers, err := client.Browsers.List(t.Context())
		if err != nil || browsers.Data[0].Name != "Work laptop" {
			t.Fatal(browsers, err)
		}
		if waited := time.Since(start); waited < 1125*time.Millisecond || waited > 1500*time.Millisecond {
			t.Error(waited)
		}
	})
}

func TestGivesUp(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		client, _ := connect(t, lost, lost, lost, late, late, late)
		_, err := client.Browsers.List(t.Context())
		var failed *bromate.ConnectionError
		if !errors.As(err, &failed) || failed.Timeout() || !strings.Contains(err.Error(), "https://api.test can't be reached") {
			t.Error(err)
		}
		start := time.Now()
		_, err = client.Browsers.List(t.Context())
		if !errors.As(err, &failed) || !failed.Timeout() {
			t.Error(err)
		}
		if waited := time.Since(start); waited < 3*time.Minute || waited > 3*time.Minute+2*time.Second {
			t.Error(waited)
		}
	})
}

func TestMakesNothingTwice(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		new := bromate.NewSession{BrowserID: "browser-1"}
		for _, failure := range []reply{answer(503, ""), lost} {
			client, _ := connect(t, failure)
			if _, err := client.Sessions.Create(t.Context(), new); err == nil {
				t.Error("it says that it worked")
			}
		}
		// It wasn't looked at.
		start := time.Now()
		client, _ := connect(t, answer(429, "{}", retryAfter("3")), answer(200, aSession))
		if _, err := client.Sessions.Create(t.Context(), new); err != nil {
			t.Error(err)
		}
		if waited := time.Since(start); waited != 3*time.Second {
			t.Error(waited)
		}
		busy, _ := connect(t, answer(429, "{}", retryAfter("3600")))
		var problem *bromate.APIError
		if _, err := busy.Browsers.List(t.Context()); !errors.As(err, &problem) || time.Since(start) != 3*time.Second {
			t.Error(err)
		}
	})
}

func TestCancellingEndsTheWaiting(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		start := time.Now()
		ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
		defer cancel()
		client, _ := connect(t, answer(503, `{"message":"Try later"}`, retryAfter("30")))
		_, err := client.Browsers.List(ctx)
		// Why it had to wait is said too.
		var problem *bromate.APIError
		if !errors.Is(err, context.DeadlineExceeded) || !errors.As(err, &problem) {
			t.Error(err)
		}
		if waited := time.Since(start); waited != 5*time.Second {
			t.Error(waited)
		}
		stopped, stop := context.WithCancel(t.Context())
		time.AfterFunc(time.Second, stop)
		client, _ = connect(t, late)
		if _, err := client.Browsers.List(stopped); !errors.Is(err, context.Canceled) {
			t.Error(err)
		}
	})
}

func TestHasEndedWhatIsGoneTheNextTime(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		client, _ := connect(t, lost, answer(404, isOver), answer(404, isOver))
		if err := client.Sessions.End(t.Context(), "session-1"); err != nil {
			t.Error(err)
		}
		var over *bromate.SessionNotFoundError
		if err := client.Sessions.End(t.Context(), "session-1"); !errors.As(err, &over) || over.ID != "session-1" {
			t.Error(err)
		}
	})
}
