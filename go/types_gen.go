// Code generated from Bromate's public API. DO NOT EDIT.

package bromate

import (
	"encoding/json"
	"log/slog"
	"time"
)

// AskedRows is which rows of a table to answer with.
type AskedRows struct {
	// Where the CSV or TSV file is, such as "/workspace/prices.csv".
	Path string `json:"path"`
	// Only rows that have all of these values, by the names of their columns. Optional.
	Where map[string]any `json:"where,omitzero"`
	// How many rows to answer with at most. 10,000 by default, which is the most. Optional, with [Ptr].
	Limit *int `json:"limit,omitzero"`
}

// BrowserUpdate is what to change about a browser.
type BrowserUpdate struct {
	// What to call it, in up to 100 characters. Optional.
	Name string `json:"name,omitzero"`
	// What the other members of the workspace may do with it. [Null] keeps it to its owner. Optional.
	Shared Nullable[BrowserShared] `json:"shared,omitzero"`
}

// NewHandoff is what a person is asked to do.
type NewHandoff struct {
	// What is to be done, for the person who reads it, such as “Sign in to your bank”. It has up to
	// 1,000 characters.
	Message string `json:"message"`
}

// NewRows is what to add to a table.
type NewRows struct {
	// Where the CSV or TSV file is, such as "/workspace/prices.csv".
	Path string `json:"path"`
	// The rows, each with its values by the names of their columns: a text, a number, a yes or no, or
	// null for nothing. Up to 10,000 at once.
	Rows []map[string]any `json:"rows"`
}

// NewScrape is which page to read, and what to answer with.
type NewScrape struct {
	// The page to read, with "https://" or "http://".
	URL string `json:"url"`
	// The browser to read it in. It can be left out while only one that this key may use is online.
	// Optional.
	BrowserID string `json:"browserId,omitzero"`
	// What to answer with: "markdown", which it is when nothing is said, "html" without what isn’t
	// content, "rawHtml" as the page has it, the "links" of the page, and a "screenshot" of all of it.
	// Optional.
	Formats []ScrapeFormat `json:"formats,omitzero"`
	// Whether Markdown and HTML leave out what is around the content, such as menus and footers. It is
	// true when nothing is said. Optional, with [Ptr].
	OnlyMainContent *bool `json:"onlyMainContent,omitzero"`
	// What has to be in the page before it is read, as a selector of Playwright: ".price", or "text=In
	// stock". Optional.
	WaitFor string `json:"waitFor,omitzero"`
	// How long it may take, in milliseconds. It is 30000 when nothing is said, and 50000 at most.
	// Optional, with [Ptr].
	Timeout *int `json:"timeout,omitzero"`
}

// NewSession is which browser to work in, and what for.
type NewSession struct {
	// The browser to work in.
	BrowserID string `json:"browserId"`
	// What it is for, in up to 100 characters. The members of the workspace see it. Optional.
	Title string `json:"title,omitzero"`
}

// NewSiteCall is what to give a function of a site, and where to call it.
type NewSiteCall struct {
	// What the function takes, in the order in which it takes it. Leave it out for nothing. Optional.
	Args []any `json:"args,omitzero"`
	// The browser whose logins it works with. It can be left out while only one that this key may use
	// is online. Optional.
	BrowserID string `json:"browserId,omitzero"`
	// The session to do it in, whose files the function finds. Without it, all calls of this key in a
	// browser share a session, which ends ten minutes after the last one. Optional.
	SessionID string `json:"sessionId,omitzero"`
	// Whether a person said yes to this call. It takes that to send something with a key that has to
	// ask first. Optional, with [Ptr].
	Confirmed *bool `json:"confirmed,omitzero"`
	// A text of your own for this one call, such as a UUID, so that you can make it again when no
	// answer came. For a day, a function that changes or sends something does so once for each key:
	// while the first call goes on, the second waits for its answer, and after that it is refused with
	// "AlreadyCalled". After an error that says that nothing was done, the same key can be used again.
	// What only reads takes no notice of it. Optional.
	CallKey string `json:"callKey,omitzero"`
}

// NewUpload is which file is to come.
type NewUpload struct {
	// Where the file is, such as "/prices/shoes.csv".
	Path string `json:"path"`
	// How many bytes the file has, up to 1 GB.
	Size int `json:"size"`
}

// UpsertedRows is what a table is to have in it.
type UpsertedRows struct {
	// Where the CSV or TSV file is, such as "/workspace/prices.csv".
	Path string `json:"path"`
	// The columns by which a row is known. Every row needs a value for each of them.
	Key []string `json:"key"`
	// The rows, each with its values by the names of their columns: a text, a number, a yes or no, or
	// null for nothing. Up to 10,000 at once.
	Rows []map[string]any `json:"rows"`
}

// ChangedRows is what came of a change to a table.
type ChangedRows struct {
	// How many rows are new.
	Added int `json:"added"`
	// How many rows were there and are different now.
	Updated int `json:"updated"`
}

// FoundRows is rows of a table.
type FoundRows struct {
	// The rows in the order of the file, each with its values by the names of their columns. All are
	// texts, as they are in the file.
	Rows []map[string]string `json:"rows"`
	// Whether the table has more rows like these.
	More bool `json:"more"`
}

// ScrapedLink is a link of a page.
type ScrapedLink struct {
	// Where it leads.
	URL string `json:"url"`
	// What it says. It is empty when it says nothing.
	Text string `json:"text"`
}

// ScrapedPage is what a page had to say. Bromate doesn’t keep it.
type ScrapedPage struct {
	// The browser it was read in.
	BrowserID string `json:"browserId"`
	// Where the page is, after the site sent the browser elsewhere.
	URL string `json:"url"`
	// What the site answered with: 200, or 404 with the page it has for that. nil when it isn’t known,
	// as for a page the browser had already.
	StatusCode *int `json:"statusCode"`
	// The title of the page. It is empty when it has none.
	Title string `json:"title"`
	// What the page says it is about. "" if there is none.
	Description string `json:"description"`
	// The language the page says it is in, such as "en" or "pt-BR". "" if there is none.
	Language string `json:"language"`
	// What the page says, as Markdown. Only there when it was asked for. "" if there is none.
	Markdown string `json:"markdown"`
	// What the page says, as HTML without scripts, styles and classes. Only there when it was asked
	// for. "" if there is none.
	HTML string `json:"html"`
	// The HTML of the page as it was when it was read, with everything in it. Only there when it was
	// asked for. "" if there is none.
	RawHTML string `json:"rawHtml"`
	// Where the page leads to, each address once. Only there when it was asked for. nil if it isn’t
	// there.
	Links []ScrapedLink `json:"links"`
	// A picture of the whole page, as a JPEG in base64. Only there when it was asked for. "" if there
	// is none.
	Screenshot string `json:"screenshot"`
}

// SessionFile is a file of a session.
type SessionFile struct {
	// Where it is, such as "/prices/shoes.csv".
	Path string `json:"path"`
	// How many bytes it has.
	Size int `json:"size"`
	// When it was last written.
	ChangedAt time.Time `json:"changedAt"`
}

// Site is a site that functions are built in for.
type Site struct {
	// What the site is called here.
	Name string `json:"name"`
	// What people call it.
	Title string `json:"title"`
	// What this key may do there. Each allows what comes before it as well: "none", "read", "change"
	// what only the user sees, "ask" to send something to others once a person said yes, and "send".
	Access SiteAccess `json:"access"`
}

// SiteAnswer is what came of a call.
type SiteAnswer struct {
	// The browser it was done in.
	BrowserID string `json:"browserId"`
	// The session it was done in. Files that the function saved are among its files.
	SessionID string `json:"sessionId"`
	// What the function answered. For one that opens a page it is an object with its URL, and the page
	// stays open in the session.
	Result json.RawMessage `json:"result"`
}

// SiteFunction is a function of a site.
type SiteFunction struct {
	// What the function is called.
	Name string `json:"name"`
	// What it does at most: "read", "change" what only the user sees, or "send" something to others.
	Level SiteLevel `json:"level"`
	// What it does.
	About string `json:"about"`
	// What goes into Args, in this order.
	Takes []SiteParameter `json:"takes"`
	// The JSON Schema of Result. An answer may have more than it says, as functions learn to tell more.
	// Null: the function answers with nothing. nil if there is none.
	Answers map[string]any `json:"answers"`
}

// SiteParameter is what a function takes at one place of Args.
type SiteParameter struct {
	// What it is called.
	Name string `json:"name"`
	// Whether it has to be given.
	Required bool `json:"required"`
	// Its JSON Schema.
	Schema map[string]any `json:"schema"`
}

// Upload is where to put a file, in parts.
type Upload struct {
	// How many bytes of the file to put at each address. The last one gets the rest.
	PartSize int `json:"partSize"`
	// One address for each part, in order. They work for an hour.
	URLs []string `json:"urls"`
}

// LogValue is what [log/slog] writes. Secrets are left out.
func (u Upload) LogValue() slog.Value {
	return slog.GroupValue(
		slog.Any("partSize", u.PartSize),
		slog.Any("urls", "..."),
	)
}

// String is what [fmt] and [log] print. Secrets are left out.
func (u Upload) String() string { return "Upload" + u.LogValue().String() }

// GoString is the same for %#v.
func (u Upload) GoString() string { return u.String() }

// BrowserShared is the Shared of [Browser]. The API may come to have others than these.
type BrowserShared string

const (
	BrowserSharedView    BrowserShared = "view"
	BrowserSharedControl BrowserShared = "control"
)

// BrowserAccess is the Access of [Browser]. The API may come to have others than these.
type BrowserAccess string

const (
	BrowserAccessView    BrowserAccess = "view"
	BrowserAccessControl BrowserAccess = "control"
	BrowserAccessManage  BrowserAccess = "manage"
)

// HandoffStatus is the Status of [Handoff]. The API may come to have others than these.
type HandoffStatus string

const (
	HandoffStatusWaiting  HandoffStatus = "waiting"
	HandoffStatusDone     HandoffStatus = "done"
	HandoffStatusDeclined HandoffStatus = "declined"
	HandoffStatusExpired  HandoffStatus = "expired"
)

// SiteAccess is the Access of [SiteDescription]. The API may come to have others than these.
type SiteAccess string

const (
	SiteAccessNone   SiteAccess = "none"
	SiteAccessRead   SiteAccess = "read"
	SiteAccessChange SiteAccess = "change"
	SiteAccessAsk    SiteAccess = "ask"
	SiteAccessSend   SiteAccess = "send"
)

// ScrapeFormat is one of the Formats of [NewScrape]. The API may come to have others than these.
type ScrapeFormat string

const (
	ScrapeFormatMarkdown   ScrapeFormat = "markdown"
	ScrapeFormatHTML       ScrapeFormat = "html"
	ScrapeFormatRawHTML    ScrapeFormat = "rawHtml"
	ScrapeFormatLinks      ScrapeFormat = "links"
	ScrapeFormatScreenshot ScrapeFormat = "screenshot"
)

// SiteLevel is the Level of [SiteFunction]. The API may come to have others than these.
type SiteLevel string

const (
	SiteLevelRead   SiteLevel = "read"
	SiteLevelChange SiteLevel = "change"
	SiteLevelSend   SiteLevel = "send"
)

// PageNotReadReason is the Reason of [PageNotReadError]. The API may come to have others than
// these.
type PageNotReadReason string

const (
	PageNotReadReasonUnreachable PageNotReadReason = "unreachable"
	PageNotReadReasonTimeout     PageNotReadReason = "timeout"
	PageNotReadReasonNotAPage    PageNotReadReason = "not_a_page"
	PageNotReadReasonTooLarge    PageNotReadReason = "too_large"
	PageNotReadReasonStopped     PageNotReadReason = "stopped"
)

// FileRefusedReason is the Reason of [FileRefusedError]. The API may come to have others than
// these.
type FileRefusedReason string

const (
	FileRefusedReasonIsFolder    FileRefusedReason = "is_folder"
	FileRefusedReasonNotInFolder FileRefusedReason = "not_in_folder"
	FileRefusedReasonBadPath     FileRefusedReason = "bad_path"
	FileRefusedReasonTooLarge    FileRefusedReason = "too_large"
	FileRefusedReasonNoRoom      FileRefusedReason = "no_room"
	FileRefusedReasonReadOnly    FileRefusedReason = "read_only"
	FileRefusedReasonNotAllowed  FileRefusedReason = "not_allowed"
	FileRefusedReasonNoTable     FileRefusedReason = "no_table"
	FileRefusedReasonColumnTwice FileRefusedReason = "column_twice"
	FileRefusedReasonBusy        FileRefusedReason = "busy"
)
