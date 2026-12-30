package bromate

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strings"
)

// APIError is an error that Bromate answered with. Those it documents have types of their own, such as
// [NotAllowedError], and [errors.As] finds this one in each of them.
type APIError struct {
	// StatusCode is the status of the answer, such as 404.
	StatusCode int
	// Message says what is wrong. It is empty if the answer didn't say.
	Message string
	// Body is the whole answer as it came, which is JSON if Bromate sent it.
	Body   []byte
	Header http.Header
}

func (e *APIError) Error() string {
	if e.Message == "" {
		return fmt.Sprintf("bromate: the answer has status %d", e.StatusCode)
	}
	return "bromate: " + e.Message
}

// ConnectionError says that Bromate can't be reached, that the connection was lost before it answered,
// or that it didn't answer in time.
type ConnectionError struct {
	BaseURL string
	Err     error
}

func (e *ConnectionError) Error() string {
	if e.Timeout() {
		return fmt.Sprintf("bromate: %s didn't answer in time: %v", e.BaseURL, e.Err)
	}
	return fmt.Sprintf("bromate: %s can't be reached: %v", e.BaseURL, e.Err)
}

// Timeout says whether it didn't answer in time.
func (e *ConnectionError) Timeout() bool {
	var late interface{ Timeout() bool }
	return errors.As(e.Err, &late) && late.Timeout()
}

func (e *ConnectionError) Unwrap() error { return e.Err }

func newConnectionError(baseURL string, err error) *ConnectionError {
	// It repeats the address.
	var failed *url.Error
	if errors.As(err, &failed) {
		err = failed.Err
	}
	return &ConnectionError{BaseURL: baseURL, Err: err}
}

func newAPIError(response *http.Response, body []byte) error {
	// Something between here and Bromate may have answered, with anything.
	var said struct {
		Tag     string `json:"_tag"`
		Message string `json:"message"`
	}
	_ = json.Unmarshal(body, &said)
	// Where the parts of a file are put, the API answers with a text.
	if strings.HasPrefix(response.Header.Get("Content-Type"), "text/plain") {
		said.Message = string(body)
	}
	problem := APIError{
		StatusCode: response.StatusCode,
		Message:    said.Message,
		Body:       body,
		Header:     response.Header,
	}
	known := knownError(said.Tag, problem)
	if known == nil {
		return &problem
	}
	_ = json.Unmarshal(body, known)
	return known
}
