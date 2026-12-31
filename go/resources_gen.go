// Code generated from Bromate's public API. DO NOT EDIT.

package bromate

import (
	"bytes"
	"context"
	"log/slog"
	"net/url"
	"time"
)

// Browsers is the Browsers of [Client].
//
// The browsers of the people in your workspace, with their logins.
type Browsers struct {
	connection *connection
}

// List lists browsers.
//
// The browsers this key may use, whether they are online or not.
func (b *Browsers) List(ctx context.Context) (*Page[Browser], error) {
	page := new(Page[Browser])
	err := b.connection.send(ctx, request{method: "GET", path: "/v1/browsers"}, page)
	if err != nil {
		return nil, err
	}
	for _, each := range page.Data {
		each.bind(b.connection)
	}
	return page, nil
}

// Get gets a browser.
//
// What it is called, whether it is online, and what you may do with it.
//
// Its errors, besides those of every request:
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
func (b *Browsers) Get(ctx context.Context, id string) (*Browser, error) {
	answer := new(Browser)
	err := b.connection.send(ctx, request{method: "GET", path: "/v1/browsers/{}", ids: []string{id}}, answer)
	if err != nil {
		return nil, err
	}
	answer.bind(b.connection)
	return answer, nil
}

// Update renames or shares a browser.
//
// Changes what is given, and leaves the rest. It takes "manage" access.
//
// Its errors, besides those of every request:
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
func (b *Browsers) Update(ctx context.Context, id string, body BrowserUpdate) (*Browser, error) {
	answer := new(Browser)
	err := b.connection.send(ctx, request{method: "PATCH", path: "/v1/browsers/{}", ids: []string{id}, body: body}, answer)
	if err != nil {
		return nil, err
	}
	answer.bind(b.connection)
	return answer, nil
}

// Remove removes a browser.
//
// Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect it
// again. It takes "manage" access.
//
// Its errors, besides those of every request:
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
func (b *Browsers) Remove(ctx context.Context, id string) error {
	return b.connection.send(ctx, request{method: "DELETE", path: "/v1/browsers/{}", ids: []string{id}}, nil)
}

// Browser is a browser that is connected to Bromate.
type Browser struct {
	// The browser’s id.
	ID string `json:"id"`
	// The member whose browser it is.
	OwnerID string `json:"ownerId"`
	// What its owner calls it, such as “Work laptop”.
	Name string `json:"name"`
	// What the other members of the workspace may do with it. "" keeps it to its owner.
	Shared BrowserShared `json:"shared"`
	// Whether it is connected to Bromate now.
	Online bool `json:"online"`
	// Whether it is private: only devices that were let in at the browser see it and work in it. Its
	// owner switches that in the extension.
	Private bool `json:"private"`
	// When it was connected to Bromate first.
	CreatedAt time.Time `json:"createdAt"`
	// When something about it changed last, such as its name or whether it is online.
	UpdatedAt time.Time `json:"updatedAt"`
	// What you may do with it: "view" is to look, "control" to work in it too, and "manage" to rename,
	// share and remove it as well.
	Access BrowserAccess `json:"access"`

	connection *connection
}

func (b *Browser) bind(connection *connection) {
	b.connection = connection
}

// Update renames or shares a browser.
//
// Changes what is given, and leaves the rest. It takes "manage" access.
//
// Its errors, besides those of every request:
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
func (b *Browser) Update(ctx context.Context, body BrowserUpdate) (*Browser, error) {
	return (&Browsers{connection: b.connection}).Update(ctx, b.ID, body)
}

// Remove removes a browser.
//
// Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect it
// again. It takes "manage" access.
//
// Its errors, besides those of every request:
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
func (b *Browser) Remove(ctx context.Context) error {
	return (&Browsers{connection: b.connection}).Remove(ctx, b.ID)
}

// Sessions is the Sessions of [Client].
//
// A session is a program’s time in a browser. What it does there goes over CDPURL.
type Sessions struct {
	// The files a program gets from pages: an invoice, an export, a picture.
	Downloads *SessionsDownloads
	// The files that an agent’s scripts work on in the session. A program puts some there before, and
	// gets what came of it after.
	Files *SessionsFiles
	// What a program needs a person for: a login, a captcha, a decision.
	Handoffs *SessionsHandoffs
	// The rows of CSV and TSV files, among the files of the session or in "/workspace". The first row
	// of a file has the names of its columns.
	Tables *SessionsTables

	connection *connection
}

// Create starts a session.
//
// Starts working in a browser. Connect to the CDPURL of the session, and open pages there.
//
// Its errors, besides those of every request:
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
//   - [BrowserIsPrivateError]: The browser is private, so only devices that were let in at the
//     browser can work in it.
//   - [BrowserOfflineError]: The browser isn’t connected to Bromate now.
//   - [TooManySessionsError]: This key has as many sessions open as it may.
func (s *Sessions) Create(ctx context.Context, body NewSession) (*Session, error) {
	answer := new(Session)
	err := s.connection.send(ctx, request{method: "POST", path: "/v1/sessions", body: body}, answer)
	if err != nil {
		return nil, err
	}
	answer.bind(s.connection)
	return answer, nil
}

// List lists sessions.
//
// The sessions this key started that aren’t over.
func (s *Sessions) List(ctx context.Context) (*Page[Session], error) {
	page := new(Page[Session])
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions"}, page)
	if err != nil {
		return nil, err
	}
	for _, each := range page.Data {
		each.bind(s.connection)
	}
	return page, nil
}

// Get gets a session.
//
// Where to connect to it, and whether a program is there now.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
func (s *Sessions) Get(ctx context.Context, id string) (*Session, error) {
	answer := new(Session)
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions/{}", ids: []string{id}}, answer)
	if err != nil {
		return nil, err
	}
	answer.bind(s.connection)
	return answer, nil
}

// End ends a session.
//
// Closes the tabs it opened, and disconnects the program.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
func (s *Sessions) End(ctx context.Context, id string) error {
	return s.connection.send(ctx, request{method: "DELETE", path: "/v1/sessions/{}", ids: []string{id}}, nil)
}

// Session is a program’s time in a browser, with the tabs it opened. It is over when it is ended,
// and ten minutes after the program disconnected or an agent’s last script in it.
type Session struct {
	// The session’s id.
	ID string `json:"id"`
	// The browser it is in.
	BrowserID string `json:"browserId"`
	// What it is for, which the members of the workspace see.
	Title string `json:"title"`
	// Whether a program is connected to it now.
	Connected bool `json:"connected"`
	// When it was started.
	CreatedAt time.Time `json:"createdAt"`
	// What to connect to with ConnectOverCDP() of Playwright, or Connect() of Puppeteer. Whoever has it
	// can use the browser until the session is over, so keep it to yourself.
	CDPURL string `json:"cdpUrl"`
	// The page where members of the workspace watch the session, and take over.
	ViewerURL string `json:"viewerUrl"`
	// The files a program gets from pages: an invoice, an export, a picture.
	Downloads *SessionDownloads `json:"-"`
	// The files that an agent’s scripts work on in the session. A program puts some there before, and
	// gets what came of it after.
	Files *SessionFiles `json:"-"`
	// What a program needs a person for: a login, a captcha, a decision.
	Handoffs *SessionHandoffs `json:"-"`
	// The rows of CSV and TSV files, among the files of the session or in "/workspace". The first row
	// of a file has the names of its columns.
	Tables *SessionTables `json:"-"`

	connection *connection
}

func (s *Session) bind(connection *connection) {
	s.connection = connection
	s.Downloads = &SessionDownloads{connection: connection, sessionID: s.ID}
	s.Files = &SessionFiles{connection: connection, sessionID: s.ID}
	s.Handoffs = &SessionHandoffs{connection: connection, sessionID: s.ID}
	s.Tables = &SessionTables{connection: connection, sessionID: s.ID}
}

// End ends a session.
//
// Closes the tabs it opened, and disconnects the program.
//
// It is made for defer session.End(ctx): when ctx is over it still has ten seconds, and being too
// late is no error.
func (s *Session) End(ctx context.Context) error {
	return finish(ctx, func(ctx context.Context) error {
		return (&Sessions{connection: s.connection}).End(ctx, s.ID)
	})
}

// LogValue is what [log/slog] writes. Secrets are left out.
func (s Session) LogValue() slog.Value {
	return slog.GroupValue(
		slog.Any("id", s.ID),
		slog.Any("browserId", s.BrowserID),
		slog.Any("title", s.Title),
		slog.Any("connected", s.Connected),
		slog.Any("createdAt", s.CreatedAt),
		slog.Any("cdpUrl", "..."),
		slog.Any("viewerUrl", s.ViewerURL),
	)
}

// String is what [fmt] and [log] print. Secrets are left out.
func (s Session) String() string { return "Session" + s.LogValue().String() }

// GoString is the same for %#v.
func (s Session) GoString() string { return s.String() }

// SessionDownloads is the Downloads of [Session].
//
// The files a program gets from pages: an invoice, an export, a picture.
type SessionDownloads struct {
	connection *connection
	sessionID  string
}

// List lists downloads.
//
// The files that pages of the session downloaded, newest first. A download is there once Bromate
// has its file, or it is clear that there won’t be one.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
func (s *SessionDownloads) List(ctx context.Context) (*Page[Download], error) {
	return (&SessionsDownloads{connection: s.connection}).List(ctx, s.sessionID)
}

// Get gets a download.
//
// Whether there is a file, and where to get it.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [DownloadNotFoundError]: There is no such download in this session, or it isn’t over yet.
func (s *SessionDownloads) Get(ctx context.Context, id string) (*Download, error) {
	return (&SessionsDownloads{connection: s.connection}).Get(ctx, s.sessionID, id)
}

// SessionFiles is the Files of [Session].
//
// The files that an agent’s scripts work on in the session. A program puts some there before, and
// gets what came of it after.
type SessionFiles struct {
	connection *connection
	sessionID  string
}

// List lists files.
//
// The files of the session, in all of its folders, up to 10,000. What pages downloaded is in the
// session’s downloads.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
func (s *SessionFiles) List(ctx context.Context) (*Page[SessionFile], error) {
	return (&SessionsFiles{connection: s.connection}).List(ctx, s.sessionID)
}

// Read reads a file.
//
// Answers with what is in the file.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileNotFoundError]: There is no such file in this session.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionFiles) Read(ctx context.Context, path string) ([]byte, error) {
	return (&SessionsFiles{connection: s.connection}).Read(ctx, s.sessionID, path)
}

// Write writes a file.
//
// Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1
// GB: a large one is sent in parts.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionFiles) Write(ctx context.Context, path string, data []byte) error {
	return (&SessionsFiles{connection: s.connection}).Write(ctx, s.sessionID, path, data)
}

// WriteFrom is Write for a file that isn’t in memory, such as an [*os.File]. It is read while it is
// sent, all of it from its beginning.
func (s *SessionFiles) WriteFrom(ctx context.Context, path string, file Source) error {
	return (&SessionsFiles{connection: s.connection}).WriteFrom(ctx, s.sessionID, path, file)
}

// CreateUpload makes an upload.
//
// Answers with where to put a file of up to 1 GB, in parts. Send each part with "PUT", in any
// order. The file is there once the last of them was answered. The addresses need no key, so you
// can give them to whoever has the file: a web page, or "curl -T".
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionFiles) CreateUpload(ctx context.Context, body NewUpload) (*Upload, error) {
	return (&SessionsFiles{connection: s.connection}).CreateUpload(ctx, s.sessionID, body)
}

// Remove deletes a file.
//
// Deletes the file, or a folder with all that is in it.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileNotFoundError]: There is no such file in this session.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionFiles) Remove(ctx context.Context, path string) error {
	return (&SessionsFiles{connection: s.connection}).Remove(ctx, s.sessionID, path)
}

// SessionHandoffs is the Handoffs of [Session].
//
// What a program needs a person for: a login, a captcha, a decision.
type SessionHandoffs struct {
	connection *connection
	sessionID  string
}

// Create asks a person for help.
//
// Asks the members of the workspace to do something in the page the program used last. Stay
// connected, and wait for the answer. A session has one handoff at a time: another one ends the one
// before.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [NoPageError]: No program is connected to the session, or it has no page open.
func (s *SessionHandoffs) Create(ctx context.Context, body NewHandoff) (*Handoff, error) {
	return (&SessionsHandoffs{connection: s.connection}).Create(ctx, s.sessionID, body)
}

// Get gets a handoff.
//
// What came of it so far.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [HandoffNotFoundError]: Nothing was asked with this id in this session.
func (s *SessionHandoffs) Get(ctx context.Context, id string) (*Handoff, error) {
	return (&SessionsHandoffs{connection: s.connection}).Get(ctx, s.sessionID, id)
}

// SessionTables is the Tables of [Session].
//
// The rows of CSV and TSV files, among the files of the session or in "/workspace". The first row
// of a file has the names of its columns.
type SessionTables struct {
	connection *connection
	sessionID  string
}

// Append adds rows.
//
// Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column that is
// new goes behind the others. What others write at the same time isn’t lost.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionTables) Append(ctx context.Context, body NewRows) (*ChangedRows, error) {
	return (&SessionsTables{connection: s.connection}).Append(ctx, s.sessionID, body)
}

// Rows finds rows.
//
// Answers with the rows of a CSV or TSV file, or only with those that have the values you ask for,
// up to 10,000. For all of a longer table, read the file.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileNotFoundError]: There is no such file in this session.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionTables) Rows(ctx context.Context, body AskedRows) (*FoundRows, error) {
	return (&SessionsTables{connection: s.connection}).Rows(ctx, s.sessionID, body)
}

// Upsert changes or adds rows.
//
// Changes the rows that have the same values in the Key columns, and adds those that aren’t there.
// Columns you leave out stay as they are. Doing it twice adds nothing twice.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionTables) Upsert(ctx context.Context, body UpsertedRows) (*ChangedRows, error) {
	return (&SessionsTables{connection: s.connection}).Upsert(ctx, s.sessionID, body)
}

// SessionsDownloads is the Downloads of [Sessions].
//
// The files a program gets from pages: an invoice, an export, a picture.
type SessionsDownloads struct {
	connection *connection
}

// List lists downloads.
//
// The files that pages of the session downloaded, newest first. A download is there once Bromate
// has its file, or it is clear that there won’t be one.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
func (s *SessionsDownloads) List(ctx context.Context, sessionID string) (*Page[Download], error) {
	page := new(Page[Download])
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions/{}/downloads", ids: []string{sessionID}}, page)
	if err != nil {
		return nil, err
	}
	return page, nil
}

// Get gets a download.
//
// Whether there is a file, and where to get it.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [DownloadNotFoundError]: There is no such download in this session, or it isn’t over yet.
func (s *SessionsDownloads) Get(ctx context.Context, sessionID, id string) (*Download, error) {
	answer := new(Download)
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions/{}/downloads/{}", ids: []string{sessionID, id}}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// Download is a file that a page of a session downloaded.
type Download struct {
	// The download’s id. Chrome calls it the guid, in its events about the download.
	ID string `json:"id"`
	// What the site calls the file.
	Filename string `json:"filename"`
	// How many bytes it has. nil without a file.
	Size *int `json:"size"`
	// Where to get the file, without a key, for an hour. Get the download again for a new one. ""
	// without a file, and 30 days after it was downloaded.
	URL string `json:"url"`
	// Why there is no file, for a person to read. "" when there is one.
	Problem string `json:"problem"`
	// When it was downloaded.
	CreatedAt time.Time `json:"createdAt"`
}

// LogValue is what [log/slog] writes. Secrets are left out.
func (d Download) LogValue() slog.Value {
	return slog.GroupValue(
		slog.Any("id", d.ID),
		slog.Any("filename", d.Filename),
		slog.Any("size", d.Size),
		slog.Any("url", "..."),
		slog.Any("problem", d.Problem),
		slog.Any("createdAt", d.CreatedAt),
	)
}

// String is what [fmt] and [log] print. Secrets are left out.
func (d Download) String() string { return "Download" + d.LogValue().String() }

// GoString is the same for %#v.
func (d Download) GoString() string { return d.String() }

// SessionsFiles is the Files of [Sessions].
//
// The files that an agent’s scripts work on in the session. A program puts some there before, and
// gets what came of it after.
type SessionsFiles struct {
	connection *connection
}

// List lists files.
//
// The files of the session, in all of its folders, up to 10,000. What pages downloaded is in the
// session’s downloads.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
func (s *SessionsFiles) List(ctx context.Context, sessionID string) (*Page[SessionFile], error) {
	page := new(Page[SessionFile])
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions/{}/files", ids: []string{sessionID}}, page)
	if err != nil {
		return nil, err
	}
	return page, nil
}

// Read reads a file.
//
// Answers with what is in the file.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileNotFoundError]: There is no such file in this session.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsFiles) Read(ctx context.Context, sessionID, path string) ([]byte, error) {
	var data []byte
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions/{}/files/content", ids: []string{sessionID}, query: url.Values{"path": {path}}, takesMinutes: true}, &data)
	return data, err
}

// Write writes a file.
//
// Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1
// GB: a large one is sent in parts.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsFiles) Write(ctx context.Context, sessionID, path string, data []byte) error {
	return s.WriteFrom(ctx, sessionID, path, bytes.NewReader(data))
}

// WriteFrom is Write for a file that isn’t in memory, such as an [*os.File]. It is read while it is
// sent, all of it from its beginning.
func (s *SessionsFiles) WriteFrom(ctx context.Context, sessionID, path string, file Source) error {
	return s.connection.write(ctx, request{method: "PUT", path: "/v1/sessions/{}/files/content", ids: []string{sessionID}, query: url.Values{"path": {path}}}, file, func(size int) (*Upload, error) {
		return s.CreateUpload(ctx, sessionID, NewUpload{Path: path, Size: size})
	})
}

// CreateUpload makes an upload.
//
// Answers with where to put a file of up to 1 GB, in parts. Send each part with "PUT", in any
// order. The file is there once the last of them was answered. The addresses need no key, so you
// can give them to whoever has the file: a web page, or "curl -T".
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsFiles) CreateUpload(ctx context.Context, sessionID string, body NewUpload) (*Upload, error) {
	answer := new(Upload)
	err := s.connection.send(ctx, request{method: "POST", path: "/v1/sessions/{}/files/uploads", ids: []string{sessionID}, body: body, canRepeat: true}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// Remove deletes a file.
//
// Deletes the file, or a folder with all that is in it.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileNotFoundError]: There is no such file in this session.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsFiles) Remove(ctx context.Context, sessionID, path string) error {
	return s.connection.send(ctx, request{method: "DELETE", path: "/v1/sessions/{}/files/content", ids: []string{sessionID}, query: url.Values{"path": {path}}}, nil)
}

// SessionsHandoffs is the Handoffs of [Sessions].
//
// What a program needs a person for: a login, a captcha, a decision.
type SessionsHandoffs struct {
	connection *connection
}

// Create asks a person for help.
//
// Asks the members of the workspace to do something in the page the program used last. Stay
// connected, and wait for the answer. A session has one handoff at a time: another one ends the one
// before.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [NoPageError]: No program is connected to the session, or it has no page open.
func (s *SessionsHandoffs) Create(ctx context.Context, sessionID string, body NewHandoff) (*Handoff, error) {
	answer := new(Handoff)
	err := s.connection.send(ctx, request{method: "POST", path: "/v1/sessions/{}/handoffs", ids: []string{sessionID}, body: body}, answer)
	if err != nil {
		return nil, err
	}
	answer.bind(s.connection, sessionID)
	return answer, nil
}

// Get gets a handoff.
//
// What came of it so far.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [HandoffNotFoundError]: Nothing was asked with this id in this session.
func (s *SessionsHandoffs) Get(ctx context.Context, sessionID, id string) (*Handoff, error) {
	answer := new(Handoff)
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sessions/{}/handoffs/{}", ids: []string{sessionID, id}}, answer)
	if err != nil {
		return nil, err
	}
	answer.bind(s.connection, sessionID)
	return answer, nil
}

// Handoff is something a program needs a person for, in the page it is in.
type Handoff struct {
	// The handoff’s id.
	ID string `json:"id"`
	// "waiting" until someone says that it is "done", or "declined". "expired" when nobody did within
	// ten minutes, or the program disconnected.
	Status HandoffStatus `json:"status"`
	// What the person said about it. "" if there is none.
	Reason string `json:"reason"`

	connection *connection
	sessionID  string
}

func (h *Handoff) bind(connection *connection, sessionID string) {
	h.connection = connection
	h.sessionID = sessionID
}

// Wait waits while its Status is "waiting", and answers with it as it is then.
//
// It asks every two seconds, until ctx is over.
func (h *Handoff) Wait(ctx context.Context) (*Handoff, error) {
	if h.Status != "waiting" {
		return h, nil
	}
	return waitWhile(ctx,
		func(each *Handoff) bool { return each.Status == "waiting" },
		func() (*Handoff, error) {
			return (&SessionsHandoffs{connection: h.connection}).Get(ctx, h.sessionID, h.ID)
		},
	)
}

// SessionsTables is the Tables of [Sessions].
//
// The rows of CSV and TSV files, among the files of the session or in "/workspace". The first row
// of a file has the names of its columns.
type SessionsTables struct {
	connection *connection
}

// Append adds rows.
//
// Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column that is
// new goes behind the others. What others write at the same time isn’t lost.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsTables) Append(ctx context.Context, sessionID string, body NewRows) (*ChangedRows, error) {
	answer := new(ChangedRows)
	err := s.connection.send(ctx, request{method: "POST", path: "/v1/sessions/{}/tables/rows", ids: []string{sessionID}, body: body}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// Rows finds rows.
//
// Answers with the rows of a CSV or TSV file, or only with those that have the values you ask for,
// up to 10,000. For all of a longer table, read the file.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileNotFoundError]: There is no such file in this session.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsTables) Rows(ctx context.Context, sessionID string, body AskedRows) (*FoundRows, error) {
	answer := new(FoundRows)
	err := s.connection.send(ctx, request{method: "POST", path: "/v1/sessions/{}/tables/query", ids: []string{sessionID}, body: body, canRepeat: true}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// Upsert changes or adds rows.
//
// Changes the rows that have the same values in the Key columns, and adds those that aren’t there.
// Columns you leave out stay as they are. Doing it twice adds nothing twice.
//
// Its errors, besides those of every request:
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [FileRefusedError]: This can’t be done with the file. Reason says why.
func (s *SessionsTables) Upsert(ctx context.Context, sessionID string, body UpsertedRows) (*ChangedRows, error) {
	answer := new(ChangedRows)
	err := s.connection.send(ctx, request{method: "PUT", path: "/v1/sessions/{}/tables/rows", ids: []string{sessionID}, body: body}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// Sites is the Sites of [Client].
//
// Functions that are built in for the sites you are signed in to, such as "gmail.list".
type Sites struct {
	connection *connection
}

// List lists sites.
//
// The sites that functions are built in for, with what this key may do on each.
func (s *Sites) List(ctx context.Context) (*Page[Site], error) {
	page := new(Page[Site])
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sites"}, page)
	if err != nil {
		return nil, err
	}
	return page, nil
}

// Get gets a site.
//
// A site with its functions: what each does, and the JSON Schemas of what it takes and of what it
// answers with.
//
// Its errors, besides those of every request:
//   - [SiteFunctionNotFoundError]: There is no such site, or it has no such function. Message has
//     the names there are.
func (s *Sites) Get(ctx context.Context, site string) (*SiteDescription, error) {
	answer := new(SiteDescription)
	err := s.connection.send(ctx, request{method: "GET", path: "/v1/sites/{}", ids: []string{site}}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// Call calls a function of a site.
//
// Does one thing on a site as the person who uses the browser, with their login there, and answers
// with what came of it. The browser asks the site as the site’s own pages do. It needs no session
// first.
//
// Its errors, besides those of every request:
//   - [WrongArgumentsError]: The function doesn’t take what is in Args. Message says why.
//   - [NotAllowedError]: You see the browser, and may not do this with it.
//   - [SiteNotAllowedError]: This key may not do that on the site.
//   - [SiteFunctionNotFoundError]: There is no such site, or it has no such function. Message has
//     the names there are.
//   - [BrowserNotFoundError]: There is no such browser, or you don’t see it.
//   - [SessionNotFoundError]: The session is over, or another key opened it.
//   - [BrowserNeededError]: No browser was given, and there isn’t exactly one online that this key
//     may use.
//   - [BrowserIsPrivateError]: The browser is private, so only devices that were let in at the
//     browser can work in it.
//   - [BrowserOfflineError]: The browser isn’t connected to Bromate now.
//   - [SessionInUseError]: A program is connected to the session over CDP.
//   - [NotSignedInError]: Nobody is signed in to the site in this browser.
//   - [CallStoppedError]: A person stopped it or works there now, it took too long, or the browser
//     went away. Nothing was sent or changed.
//   - [AlreadyCalledError]: A call with the same CallKey was made before, and did what it was to
//     do. Nothing was done this time.
//   - [MaybeSentError]: It isn’t known whether the site did it. Don’t send this again before you
//     looked, or it may be done twice.
//   - [NeedsConfirmationError]: It would send something, and this key has to ask a person first.
//     Nothing was sent. After a yes, send the same again with Confirmed.
//   - [TooManySessionsError]: This key has as many sessions open as it may.
//   - [SiteFailedError]: The site refused, or answered with something else than expected.
func (s *Sites) Call(ctx context.Context, site, name string, body NewSiteCall) (*SiteAnswer, error) {
	answer := new(SiteAnswer)
	err := s.connection.send(ctx, request{method: "POST", path: "/v1/sites/{}/{}", ids: []string{site, name}, body: body, takesMinutes: true}, answer)
	if err != nil {
		return nil, err
	}
	return answer, nil
}

// SiteDescription is a site with its functions.
type SiteDescription struct {
	// What the site is called here.
	Name string `json:"name"`
	// What people call it.
	Title string `json:"title"`
	// What this key may do there. Each allows what comes before it as well: "none", "read", "change"
	// what only the user sees, "ask" to send something to others once a person said yes, and "send".
	Access SiteAccess `json:"access"`
	// What is true of all of its functions, such as how things are called there.
	About string `json:"about"`
	// Its functions.
	Functions []SiteFunction `json:"functions"`
}
