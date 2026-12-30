package bromate

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"maps"
	"math/rand/v2"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const (
	firstDelay = 500 * time.Millisecond
	// A server that asks for a longer wait than this gets its error returned instead.
	longestWait = time.Minute
	pollEvery   = 2 * time.Second
	// How long something may still take that has to happen after its context is over.
	grace = 10 * time.Second
)

// connection sends requests, and sends them again.
type connection struct {
	apiKey     string
	baseURL    string
	timeout    time.Duration // 0 is what is usual for the request.
	maxRetries int
	headers    http.Header
	http       *http.Client
}

type request struct {
	method string
	// With {} for each of the ids.
	path  string
	ids   []string
	query url.Values
	// An *io.SectionReader is sent as it is, and everything else as JSON.
	body any
	// Whether it can take longer than most until there is an answer.
	takesMinutes bool
	// Whether it does no harm to send it twice although it is a POST.
	canRepeat bool
	// Whether path is a whole address, which needs no key.
	isSigned bool
}

// content is what a request has in it, and what that is.
type content struct {
	mediaType string
	bytes     *io.SectionReader
}

// write sends a file in one request, or in parts if it is too large for that. createUpload says where
// those go.
func (c *connection) write(ctx context.Context, r request, file Source, createUpload func(size int) (*Upload, error)) error {
	size, err := file.Seek(0, io.SeekEnd)
	if err != nil {
		return fmt.Errorf("bromate: %w", err)
	}
	r.takesMinutes = true
	if size <= largestRequest {
		r.body = io.NewSectionReader(file, 0, size)
		return c.send(ctx, r, nil)
	}
	upload, err := createUpload(int(size))
	if err != nil {
		return err
	}
	for index, address := range upload.URLs {
		start := int64(index) * int64(upload.PartSize)
		part := io.NewSectionReader(file, start, min(int64(upload.PartSize), size-start))
		err := c.send(ctx, request{method: r.method, path: address, body: part, takesMinutes: true, isSigned: true}, nil)
		if err != nil {
			return err
		}
	}
	return nil
}

// send reads what comes back into answer, unless that is nil. A *[]byte gets it as it is.
func (c *connection) send(ctx context.Context, r request, answer any) error {
	path, err := pathOf(r)
	if err != nil {
		return err
	}
	sent, err := contentOf(r.body)
	if err != nil {
		return err
	}
	for retries := 0; ; retries++ {
		err := c.try(ctx, r, path, sent, answer)
		if err == nil {
			return nil
		}
		// The try before did it, and its answer was lost.
		if retries > 0 && r.method == http.MethodDelete && isNotFound(err) {
			return nil
		}
		if retries >= c.maxRetries || !mayHelp(r.canRepeat || r.method != http.MethodPost, err) {
			return err
		}
		delay := delayAfter(err, retries)
		if delay > longestWait {
			return err
		}
		if over := sleep(ctx, delay); over != nil {
			return fmt.Errorf("%w (%w)", err, over)
		}
	}
}

func (c *connection) try(ctx context.Context, r request, path string, sent content, answer any) error {
	inTime, cancel := context.WithTimeout(ctx, c.timeoutOf(r))
	defer cancel()
	address := c.baseURL + path
	if r.isSigned {
		address = path
	}
	request, err := http.NewRequestWithContext(inTime, r.method, address, http.NoBody)
	if err != nil {
		return fmt.Errorf("bromate: %w", err)
	}
	if sent.bytes != nil && sent.bytes.Size() > 0 {
		// The transport may still read the one before, so each has a place of its own in the file.
		request.GetBody = func() (io.ReadCloser, error) {
			return io.NopCloser(io.NewSectionReader(sent.bytes, 0, sent.bytes.Size())), nil
		}
		request.Body, _ = request.GetBody()
		request.ContentLength = sent.bytes.Size()
	}
	request.Header.Set("Accept", "application/json, application/octet-stream")
	request.Header.Set("Authorization", "Bearer "+c.apiKey)
	if sent.mediaType != "" {
		request.Header.Set("Content-Type", sent.mediaType)
	}
	maps.Copy(request.Header, c.headers)
	if r.isSigned {
		request.Header.Del("Authorization")
	}

	response, text, err := c.exchange(request)
	if err != nil {
		if ctx.Err() != nil {
			return fmt.Errorf("bromate: %w", ctx.Err())
		}
		return newConnectionError(c.baseURL, err)
	}
	if response.StatusCode < 200 || response.StatusCode > 299 {
		return newAPIError(response, text)
	}
	if data, ok := answer.(*[]byte); ok {
		*data = text
		return nil
	}
	if answer == nil {
		if len(text) == 0 {
			return nil
		}
		answer = new(any)
	}
	if err := json.Unmarshal(text, answer); err != nil {
		return fmt.Errorf("bromate: %s answered with something unexpected: is it Bromate's API? %w", c.baseURL, err)
	}
	return nil
}

func (c *connection) timeoutOf(r request) time.Duration {
	switch {
	case c.timeout != 0:
		return c.timeout
	case r.takesMinutes:
		return 10 * time.Minute
	default:
		return time.Minute
	}
}

func (c *connection) exchange(request *http.Request) (*http.Response, []byte, error) {
	response, err := c.http.Do(request)
	if err != nil {
		return nil, nil, err
	}
	defer response.Body.Close()
	text, err := io.ReadAll(response.Body)
	return response, text, err
}

func contentOf(body any) (content, error) {
	switch body := body.(type) {
	case nil:
		return content{}, nil
	case *io.SectionReader:
		return content{"application/octet-stream", body}, nil
	default:
		text, err := json.Marshal(body)
		if err != nil {
			return content{}, fmt.Errorf("bromate: %w", err)
		}
		return content{"application/json", io.NewSectionReader(bytes.NewReader(text), 0, int64(len(text)))}, nil
	}
}

// pathOf puts the ids in the path, and the query after it. An id that is empty, or goes up, would lead
// somewhere else.
func pathOf(r request) (string, error) {
	path := r.path
	for _, id := range r.ids {
		if id == "" || id == "." || id == ".." {
			return "", fmt.Errorf("bromate: %q is no id", id)
		}
		path = strings.Replace(path, "{}", url.PathEscape(id), 1)
	}
	if len(r.query) > 0 {
		path += "?" + r.query.Encode()
	}
	return path, nil
}

func isNotFound(err error) bool {
	var problem *APIError
	return errors.As(err, &problem) && problem.StatusCode == http.StatusNotFound
}

// mayHelp says whether to send a request again. One that makes something may have made it, unless
// Bromate says that it didn't even look.
func mayHelp(canRepeat bool, err error) bool {
	var problem *APIError
	if errors.As(err, &problem) {
		return problem.StatusCode == http.StatusTooManyRequests ||
			problem.StatusCode >= 500 && canRepeat
	}
	var lost *ConnectionError
	return errors.As(err, &lost) && canRepeat
}

// delayAfter is as long as Bromate asks for, or longer each time, and not the same for all who wait.
func delayAfter(err error, retries int) time.Duration {
	var problem *APIError
	if errors.As(err, &problem) {
		seconds, err := strconv.ParseFloat(problem.Header.Get("Retry-After"), 64)
		if err == nil && seconds >= 0 {
			// More than this is refused, and could be too much for a Duration.
			return time.Duration(min(seconds, 2*longestWait.Seconds()) * float64(time.Second))
		}
	}
	delay := firstDelay << min(retries, 4)
	return time.Duration(float64(delay) * (0.75 + rand.Float64()/4))
}

func sleep(ctx context.Context, delay time.Duration) error {
	select {
	case <-time.After(delay):
		return nil
	case <-ctx.Done():
		return ctx.Err()
	}
}

// waitWhile asks again until it is something else.
func waitWhile[T any](ctx context.Context, isWaiting func(*T) bool, ask func() (*T, error)) (*T, error) {
	for {
		value, err := ask()
		if err != nil {
			return nil, err
		}
		if !isWaiting(value) {
			return value, nil
		}
		if err := sleep(ctx, pollEvery); err != nil {
			return nil, fmt.Errorf("bromate: %w", err)
		}
	}
}

// finish ends something in a defer, where ctx is often over: that is why the program got there. So it
// doesn't stop with ctx, but some time after it. What is gone already needs no ending.
func finish(ctx context.Context, end func(context.Context) error) error {
	longer, cancel := context.WithCancel(context.WithoutCancel(ctx))
	defer cancel()
	stop := context.AfterFunc(ctx, func() {
		_ = sleep(longer, grace)
		cancel()
	})
	defer stop()
	if err := end(longer); !isNotFound(err) {
		return err
	}
	return nil
}
