// Code generated from Bromate's public API. DO NOT EDIT.

package bromate

// AlreadyCalledError says that a call with the same CallKey was made before, and did what it was to
// do. Nothing was done this time.
type AlreadyCalledError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *AlreadyCalledError) Unwrap() error { return &e.APIError }

// BrowserIsPrivateError says that the browser is private, so only devices that were let in at the
// browser can work in it.
type BrowserIsPrivateError struct {
	APIError `json:"-"`
	// The browser’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *BrowserIsPrivateError) Unwrap() error { return &e.APIError }

// BrowserNeededError says that no browser was given, and there isn’t exactly one online that this
// key may use.
type BrowserNeededError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *BrowserNeededError) Unwrap() error { return &e.APIError }

// BrowserNotFoundError says that there is no such browser, or you don’t see it.
type BrowserNotFoundError struct {
	APIError `json:"-"`
	// The browser’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *BrowserNotFoundError) Unwrap() error { return &e.APIError }

// BrowserOfflineError says that the browser isn’t connected to Bromate now.
type BrowserOfflineError struct {
	APIError `json:"-"`
	// The browser’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *BrowserOfflineError) Unwrap() error { return &e.APIError }

// CallStoppedError says that a person stopped it or works there now, it took too long, or the
// browser went away. Nothing was sent or changed.
type CallStoppedError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *CallStoppedError) Unwrap() error { return &e.APIError }

// DownloadNotFoundError says that there is no such download in this session, or it isn’t over yet.
type DownloadNotFoundError struct {
	APIError `json:"-"`
	// The download’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *DownloadNotFoundError) Unwrap() error { return &e.APIError }

// FileNotFoundError says that there is no such file in this session.
type FileNotFoundError struct {
	APIError `json:"-"`
	// Where the file is, such as "/prices/shoes.csv".
	Path string `json:"path"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *FileNotFoundError) Unwrap() error { return &e.APIError }

// FileRefusedError says that this can’t be done with the file. Reason says why.
type FileRefusedError struct {
	APIError `json:"-"`
	// Where the file is, such as "/prices/shoes.csv".
	Path string `json:"path"`
	// "is_folder": there is a folder at this path. "not_in_folder": a part of the path is a file.
	// "bad_path": no file can have this path. "too_large": a file has 1 GB at most, and one that is
	// written in one request 25 MB. A table has 10 MB at most, unless rows are only added. "no_room":
	// the session has 5 GB of files. "read_only": what pages downloaded can’t be changed.
	// "not_allowed": this key may not use the files of the workspace, which are in "/workspace".
	// "no_table": the name of a table ends with ".csv" or ".tsv", and it is in UTF-8. "column_twice":
	// two columns of the table have the same name. "busy": others keep changing the file. Nothing was
	// written, so try again.
	Reason FileRefusedReason `json:"reason"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *FileRefusedError) Unwrap() error { return &e.APIError }

// HandoffNotFoundError says that nothing was asked with this id in this session.
type HandoffNotFoundError struct {
	APIError `json:"-"`
	// The handoff’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *HandoffNotFoundError) Unwrap() error { return &e.APIError }

// InvalidRequestError says that something in the request is missing or wrong. Message says what.
type InvalidRequestError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *InvalidRequestError) Unwrap() error { return &e.APIError }

// MaybeSentError says that it isn’t known whether the site did it. Don’t send this again before you
// looked, or it may be done twice.
type MaybeSentError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *MaybeSentError) Unwrap() error { return &e.APIError }

// NeedsConfirmationError says that it would send something, and this key has to ask a person first.
// Nothing was sent. After a yes, send the same again with Confirmed.
type NeedsConfirmationError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *NeedsConfirmationError) Unwrap() error { return &e.APIError }

// NoPageError says that no program is connected to the session, or it has no page open.
type NoPageError struct {
	APIError `json:"-"`
	// The session’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *NoPageError) Unwrap() error { return &e.APIError }

// NotAllowedError says that you see the browser, and may not do this with it.
type NotAllowedError struct {
	APIError `json:"-"`
	// The access it takes.
	Needs BrowserAccess `json:"needs"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *NotAllowedError) Unwrap() error { return &e.APIError }

// NotSignedInError says that nobody is signed in to the site in this browser.
type NotSignedInError struct {
	APIError `json:"-"`
	// What the site is called here.
	Site string `json:"site"`
	// Where to sign in, in this browser.
	URL string `json:"url"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *NotSignedInError) Unwrap() error { return &e.APIError }

// PageNotReadError says that the browser couldn’t read the page. Reason says why.
type PageNotReadError struct {
	APIError `json:"-"`
	// "unreachable": the browser didn’t get to the site. "timeout": the page, or what to wait for,
	// didn’t come in time. "not_a_page": it is a file, such as a PDF. "too_large": there is more than
	// fits into an answer. "stopped": a person stopped it, or the browser went offline.
	Reason PageNotReadReason `json:"reason"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *PageNotReadError) Unwrap() error { return &e.APIError }

// PagesNotAllowedError says that this key only calls functions of sites, and doesn’t work in pages.
type PagesNotAllowedError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *PagesNotAllowedError) Unwrap() error { return &e.APIError }

// SessionInUseError says that a program is connected to the session over CDP.
type SessionInUseError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *SessionInUseError) Unwrap() error { return &e.APIError }

// SessionNotFoundError says that the session is over, or another key opened it.
type SessionNotFoundError struct {
	APIError `json:"-"`
	// The session’s id.
	ID string `json:"id"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *SessionNotFoundError) Unwrap() error { return &e.APIError }

// SiteFailedError says that the site refused, or answered with something else than expected.
type SiteFailedError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *SiteFailedError) Unwrap() error { return &e.APIError }

// SiteFunctionNotFoundError says that there is no such site, or it has no such function. Message
// has the names there are.
type SiteFunctionNotFoundError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *SiteFunctionNotFoundError) Unwrap() error { return &e.APIError }

// SiteNotAllowedError says that this key may not do that on the site.
type SiteNotAllowedError struct {
	APIError `json:"-"`
	// What the site is called here.
	Site string `json:"site"`
	// What the key would have to be allowed there: to "read", to "change" what only the user sees, or
	// to "send" something to others.
	Needs SiteLevel `json:"needs"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *SiteNotAllowedError) Unwrap() error { return &e.APIError }

// TooManySessionsError says that this key has as many sessions open as it may.
type TooManySessionsError struct {
	APIError `json:"-"`
	// How many it may have open at a time.
	Limit int `json:"limit"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *TooManySessionsError) Unwrap() error { return &e.APIError }

// UnauthorizedError says that the key is missing or wrong, or it was removed.
type UnauthorizedError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *UnauthorizedError) Unwrap() error { return &e.APIError }

// WrongArgumentsError says that the function doesn’t take what is in Args. Message says why.
type WrongArgumentsError struct {
	APIError `json:"-"`
}

// Unwrap lets [errors.As] find the [APIError] in it.
func (e *WrongArgumentsError) Unwrap() error { return &e.APIError }

// knownError is the error that an answer says it is, or nil when it is none of these.
func knownError(tag string, problem APIError) error {
	switch tag {
	case "AlreadyCalled":
		return &AlreadyCalledError{APIError: problem}
	case "BrowserIsPrivate":
		return &BrowserIsPrivateError{APIError: problem}
	case "BrowserNeeded":
		return &BrowserNeededError{APIError: problem}
	case "BrowserNotFound":
		return &BrowserNotFoundError{APIError: problem}
	case "BrowserOffline":
		return &BrowserOfflineError{APIError: problem}
	case "CallStopped":
		return &CallStoppedError{APIError: problem}
	case "DownloadNotFound":
		return &DownloadNotFoundError{APIError: problem}
	case "FileNotFound":
		return &FileNotFoundError{APIError: problem}
	case "FileRefused":
		return &FileRefusedError{APIError: problem}
	case "HandoffNotFound":
		return &HandoffNotFoundError{APIError: problem}
	case "InvalidRequest":
		return &InvalidRequestError{APIError: problem}
	case "MaybeSent":
		return &MaybeSentError{APIError: problem}
	case "NeedsConfirmation":
		return &NeedsConfirmationError{APIError: problem}
	case "NoPage":
		return &NoPageError{APIError: problem}
	case "NotAllowed":
		return &NotAllowedError{APIError: problem}
	case "NotSignedIn":
		return &NotSignedInError{APIError: problem}
	case "PageNotRead":
		return &PageNotReadError{APIError: problem}
	case "PagesNotAllowed":
		return &PagesNotAllowedError{APIError: problem}
	case "SessionInUse":
		return &SessionInUseError{APIError: problem}
	case "SessionNotFound":
		return &SessionNotFoundError{APIError: problem}
	case "SiteFailed":
		return &SiteFailedError{APIError: problem}
	case "SiteFunctionNotFound":
		return &SiteFunctionNotFoundError{APIError: problem}
	case "SiteNotAllowed":
		return &SiteNotAllowedError{APIError: problem}
	case "TooManySessions":
		return &TooManySessionsError{APIError: problem}
	case "Unauthorized":
		return &UnauthorizedError{APIError: problem}
	case "WrongArguments":
		return &WrongArgumentsError{APIError: problem}
	}
	return nil
}
