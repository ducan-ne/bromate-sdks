// Made from the public API of Bromate. What is changed here is lost the next time.

use serde::Deserialize;

use super::types::{BrowserAccess, FileRefusedReason, PageNotReadReason, SiteLevel};

/// Which error the API answered with, and what it says about it.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(tag = "_tag")]
pub enum ApiError {
    /// A call with the same `call_key` was made before, and did what it was to do. Nothing was
    /// done this time.
    AlreadyCalled(AlreadyCalled),
    /// The browser is private, so only devices that were let in at the browser can work in it.
    BrowserIsPrivate(BrowserIsPrivate),
    /// No browser was given, and there isn’t exactly one online that this key may use.
    BrowserNeeded(BrowserNeeded),
    /// There is no such browser, or you don’t see it.
    BrowserNotFound(BrowserNotFound),
    /// The browser isn’t connected to Bromate now.
    BrowserOffline(BrowserOffline),
    /// A person stopped it or works there now, it took too long, or the browser went away. Nothing
    /// was sent or changed.
    CallStopped(CallStopped),
    /// There is no such download in this session, or it isn’t over yet.
    DownloadNotFound(DownloadNotFound),
    /// There is no such file in this session.
    FileNotFound(FileNotFound),
    /// This can’t be done with the file. `reason` says why.
    FileRefused(FileRefused),
    /// Nothing was asked with this id in this session.
    HandoffNotFound(HandoffNotFound),
    /// Something in the request is missing or wrong. `message` says what.
    InvalidRequest(InvalidRequest),
    /// It isn’t known whether the site did it. Don’t send this again before you looked, or it may
    /// be done twice.
    MaybeSent(MaybeSent),
    /// It would send something, and this key has to ask a person first. Nothing was sent. After a
    /// yes, send the same again with `confirmed`.
    NeedsConfirmation(NeedsConfirmation),
    /// No program is connected to the session, or it has no page open.
    NoPage(NoPage),
    /// You see the browser, and may not do this with it.
    NotAllowed(NotAllowed),
    /// Nobody is signed in to the site in this browser.
    NotSignedIn(NotSignedIn),
    /// The browser couldn’t read the page. `reason` says why.
    PageNotRead(PageNotRead),
    /// This key only calls functions of sites, and doesn’t work in pages.
    PagesNotAllowed(PagesNotAllowed),
    /// A program is connected to the session over CDP.
    SessionInUse(SessionInUse),
    /// The session is over, or another key opened it.
    SessionNotFound(SessionNotFound),
    /// The site refused, or answered with something else than expected.
    SiteFailed(SiteFailed),
    /// There is no such site, or it has no such function. `message` has the names there are.
    SiteFunctionNotFound(SiteFunctionNotFound),
    /// This key may not do that on the site.
    SiteNotAllowed(SiteNotAllowed),
    /// This key has as many sessions open as it may.
    TooManySessions(TooManySessions),
    /// The key is missing or wrong, or it was removed.
    Unauthorized(Unauthorized),
    /// The function doesn’t take what is in `args`. `message` says why.
    WrongArguments(WrongArguments),
    /// One that this version of the SDK doesn’t know.
    #[serde(other)]
    Unknown,
}

/// A call with the same `call_key` was made before, and did what it was to do. Nothing was
/// done this time.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct AlreadyCalled {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The browser is private, so only devices that were let in at the browser can work in it.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct BrowserIsPrivate {
    /// The browser’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// No browser was given, and there isn’t exactly one online that this key may use.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct BrowserNeeded {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// There is no such browser, or you don’t see it.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct BrowserNotFound {
    /// The browser’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The browser isn’t connected to Bromate now.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct BrowserOffline {
    /// The browser’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// A person stopped it or works there now, it took too long, or the browser went away. Nothing
/// was sent or changed.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct CallStopped {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// There is no such download in this session, or it isn’t over yet.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct DownloadNotFound {
    /// The download’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// There is no such file in this session.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct FileNotFound {
    /// Where the file is, such as `/prices/shoes.csv`.
    pub path: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// This can’t be done with the file. `reason` says why.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct FileRefused {
    /// Where the file is, such as `/prices/shoes.csv`.
    pub path: String,
    /// `IsFolder`: there is a folder at this path. `NotInFolder`: a part of the path is a file.
    /// `BadPath`: no file can have this path. `TooLarge`: a file has 1 GB at most, and one that is
    /// written in one request 25 MB. A table has 10 MB at most, unless rows are only added.
    /// `NoRoom`: the session has 5 GB of files. `ReadOnly`: what pages downloaded can’t be
    /// changed. `NotAllowed`: this key may not use the files of the workspace, which are in
    /// `/workspace`. `NoTable`: the name of a table ends with `.csv` or `.tsv`, and it is in
    /// UTF-8. `ColumnTwice`: two columns of the table have the same name. `Busy`: others keep
    /// changing the file. Nothing was written, so try again.
    pub reason: FileRefusedReason,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// Nothing was asked with this id in this session.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct HandoffNotFound {
    /// The handoff’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// Something in the request is missing or wrong. `message` says what.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct InvalidRequest {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// It isn’t known whether the site did it. Don’t send this again before you looked, or it may
/// be done twice.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct MaybeSent {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// It would send something, and this key has to ask a person first. Nothing was sent. After a
/// yes, send the same again with `confirmed`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct NeedsConfirmation {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// No program is connected to the session, or it has no page open.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct NoPage {
    /// The session’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// You see the browser, and may not do this with it.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct NotAllowed {
    /// The access it takes.
    pub needs: BrowserAccess,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// Nobody is signed in to the site in this browser.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct NotSignedIn {
    /// What the site is called here.
    pub site: String,
    /// Where to sign in, in this browser.
    pub url: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The browser couldn’t read the page. `reason` says why.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct PageNotRead {
    /// `Unreachable`: the browser didn’t get to the site. `Timeout`: the page, or what to wait
    /// for, didn’t come in time. `NotAPage`: it is a file, such as a PDF. `TooLarge`: there is
    /// more than fits into an answer. `Stopped`: a person stopped it, or the browser went offline.
    pub reason: PageNotReadReason,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// This key only calls functions of sites, and doesn’t work in pages.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct PagesNotAllowed {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// A program is connected to the session over CDP.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SessionInUse {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The session is over, or another key opened it.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SessionNotFound {
    /// The session’s id.
    pub id: String,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The site refused, or answered with something else than expected.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SiteFailed {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// There is no such site, or it has no such function. `message` has the names there are.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SiteFunctionNotFound {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// This key may not do that on the site.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SiteNotAllowed {
    /// What the site is called here.
    pub site: String,
    /// What the key would have to be allowed there: to `Read`, to `Change` what only the user
    /// sees, or to `Send` something to others.
    pub needs: SiteLevel,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// This key has as many sessions open as it may.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct TooManySessions {
    /// How many it may have open at a time.
    pub limit: i64,
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The key is missing or wrong, or it was removed.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct Unauthorized {
    /// What is wrong, for a person to read.
    pub message: String,
}

/// The function doesn’t take what is in `args`. `message` says why.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct WrongArguments {
    /// What is wrong, for a person to read.
    pub message: String,
}
