// Made from the public API of Bromate. What is changed here is lost the next time.

use std::collections::HashMap;
use std::fmt;

use jiff::Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// One of `View`, `Control`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum BrowserShared {
    #[serde(rename = "view")]
    View,
    #[serde(rename = "control")]
    Control,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `View`, `Control`, `Manage`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum BrowserAccess {
    #[serde(rename = "view")]
    View,
    #[serde(rename = "control")]
    Control,
    #[serde(rename = "manage")]
    Manage,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `Waiting`, `Done`, `Declined`, `Expired`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum HandoffStatus {
    #[serde(rename = "waiting")]
    Waiting,
    #[serde(rename = "done")]
    Done,
    #[serde(rename = "declined")]
    Declined,
    #[serde(rename = "expired")]
    Expired,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `None`, `Read`, `Change`, `Ask`, `Send`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum SiteAccess {
    #[serde(rename = "none")]
    None,
    #[serde(rename = "read")]
    Read,
    #[serde(rename = "change")]
    Change,
    #[serde(rename = "ask")]
    Ask,
    #[serde(rename = "send")]
    Send,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `Markdown`, `Html`, `RawHtml`, `Links`, `Screenshot`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum ScrapeFormat {
    #[serde(rename = "markdown")]
    Markdown,
    #[serde(rename = "html")]
    Html,
    #[serde(rename = "rawHtml")]
    RawHtml,
    #[serde(rename = "links")]
    Links,
    #[serde(rename = "screenshot")]
    Screenshot,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `Read`, `Change`, `Send`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum SiteLevel {
    #[serde(rename = "read")]
    Read,
    #[serde(rename = "change")]
    Change,
    #[serde(rename = "send")]
    Send,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `Unreachable`, `Timeout`, `NotAPage`, `TooLarge`, `Stopped`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum PageNotReadReason {
    #[serde(rename = "unreachable")]
    Unreachable,
    #[serde(rename = "timeout")]
    Timeout,
    #[serde(rename = "not_a_page")]
    NotAPage,
    #[serde(rename = "too_large")]
    TooLarge,
    #[serde(rename = "stopped")]
    Stopped,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// One of `IsFolder`, `NotInFolder`, `BadPath`, `TooLarge`, `NoRoom`, `ReadOnly`,
/// `NotAllowed`, `NoTable`, `ColumnTwice`, `Busy`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub enum FileRefusedReason {
    #[serde(rename = "is_folder")]
    IsFolder,
    #[serde(rename = "not_in_folder")]
    NotInFolder,
    #[serde(rename = "bad_path")]
    BadPath,
    #[serde(rename = "too_large")]
    TooLarge,
    #[serde(rename = "no_room")]
    NoRoom,
    #[serde(rename = "read_only")]
    ReadOnly,
    #[serde(rename = "not_allowed")]
    NotAllowed,
    #[serde(rename = "no_table")]
    NoTable,
    #[serde(rename = "column_twice")]
    ColumnTwice,
    #[serde(rename = "busy")]
    Busy,
    /// One that this version of the SDK doesn’t know, as the API calls it.
    #[serde(untagged)]
    Unknown(String),
}

/// Which rows of a table to answer with.
#[derive(Clone, Debug, Serialize)]
pub struct AskedRows {
    path: String,
    #[serde(rename = "where")]
    #[serde(skip_serializing_if = "Option::is_none")]
    where_: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    limit: Option<i64>,
}

impl AskedRows {
    /// - `path`: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
    pub fn new(path: impl Into<String>) -> Self {
        Self {
            path: path.into(),
            where_: None,
            limit: None,
        }
    }

    /// Only rows that have all of these values, by the names of their columns.
    pub fn where_(mut self, where_: Value) -> Self {
        self.where_ = Some(where_);
        self
    }

    /// How many rows to answer with at most. 10,000 by default, which is the most.
    pub fn limit(mut self, limit: i64) -> Self {
        self.limit = Some(limit);
        self
    }
}

/// What to change about a browser.
#[derive(Clone, Debug, Default, Serialize)]
pub struct BrowserUpdate {
    #[serde(skip_serializing_if = "Option::is_none")]
    name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    shared: Option<Option<BrowserShared>>,
}

impl BrowserUpdate {
    /// Says nothing yet.
    pub fn new() -> Self {
        Self::default()
    }

    /// What to call it, in up to 100 characters.
    pub fn name(mut self, name: impl Into<String>) -> Self {
        self.name = Some(name.into());
        self
    }

    /// What the other members of the workspace may do with it. `None` keeps it to its owner.
    pub fn shared(mut self, shared: impl Into<Option<BrowserShared>>) -> Self {
        self.shared = Some(shared.into());
        self
    }
}

/// What a person is asked to do.
#[derive(Clone, Debug, Serialize)]
pub struct NewHandoff {
    message: String,
}

impl NewHandoff {
    /// - `message`: What is to be done, for the person who reads it, such as “Sign in to your
    ///   bank”. It has up to 1,000 characters.
    pub fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}

/// What to add to a table.
#[derive(Clone, Debug, Serialize)]
pub struct NewRows {
    path: String,
    rows: Vec<Value>,
}

impl NewRows {
    /// - `path`: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
    /// - `rows`: The rows, each with its values by the names of their columns: a text, a number, a
    ///   yes or no, or null for nothing. Up to 10,000 at once.
    pub fn new(path: impl Into<String>, rows: impl Into<Vec<Value>>) -> Self {
        Self {
            path: path.into(),
            rows: rows.into(),
        }
    }
}

/// Which page to read, and what to answer with.
#[derive(Clone, Debug, Serialize)]
pub struct NewScrape {
    url: String,
    #[serde(rename = "browserId")]
    #[serde(skip_serializing_if = "Option::is_none")]
    browser_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    formats: Option<Vec<ScrapeFormat>>,
    #[serde(rename = "onlyMainContent")]
    #[serde(skip_serializing_if = "Option::is_none")]
    only_main_content: Option<bool>,
    #[serde(rename = "waitFor")]
    #[serde(skip_serializing_if = "Option::is_none")]
    wait_for: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    timeout: Option<i64>,
}

impl NewScrape {
    /// - `url`: The page to read, with `https://` or `http://`.
    pub fn new(url: impl Into<String>) -> Self {
        Self {
            url: url.into(),
            browser_id: None,
            formats: None,
            only_main_content: None,
            wait_for: None,
            timeout: None,
        }
    }

    /// The browser to read it in. It can be left out while only one that this key may use is
    /// online.
    pub fn browser_id(mut self, browser_id: impl Into<String>) -> Self {
        self.browser_id = Some(browser_id.into());
        self
    }

    /// What to answer with: `Markdown`, which it is when nothing is said, `Html` without what
    /// isn’t content, `RawHtml` as the page has it, the `Links` of the page, and a `Screenshot` of
    /// all of it.
    pub fn formats(mut self, formats: impl Into<Vec<ScrapeFormat>>) -> Self {
        self.formats = Some(formats.into());
        self
    }

    /// Whether `Markdown` and `Html` leave out what is around the content, such as menus and
    /// footers. It is `true` when nothing is said.
    pub fn only_main_content(mut self, only_main_content: bool) -> Self {
        self.only_main_content = Some(only_main_content);
        self
    }

    /// What has to be in the page before it is read, as a selector of Playwright: `.price`, or
    /// `text=In stock`.
    pub fn wait_for(mut self, wait_for: impl Into<String>) -> Self {
        self.wait_for = Some(wait_for.into());
        self
    }

    /// How long it may take, in milliseconds. It is 30000 when nothing is said, and 50000 at most.
    pub fn timeout(mut self, timeout: i64) -> Self {
        self.timeout = Some(timeout);
        self
    }
}

/// Which browser to work in, and what for.
#[derive(Clone, Debug, Serialize)]
pub struct NewSession {
    #[serde(rename = "browserId")]
    browser_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    title: Option<String>,
}

impl NewSession {
    /// - `browser_id`: The browser to work in.
    pub fn new(browser_id: impl Into<String>) -> Self {
        Self {
            browser_id: browser_id.into(),
            title: None,
        }
    }

    /// What it is for, in up to 100 characters. The members of the workspace see it.
    pub fn title(mut self, title: impl Into<String>) -> Self {
        self.title = Some(title.into());
        self
    }
}

/// What to give a function of a site, and where to call it.
#[derive(Clone, Debug, Default, Serialize)]
pub struct NewSiteCall {
    #[serde(skip_serializing_if = "Option::is_none")]
    args: Option<Vec<Value>>,
    #[serde(rename = "browserId")]
    #[serde(skip_serializing_if = "Option::is_none")]
    browser_id: Option<String>,
    #[serde(rename = "sessionId")]
    #[serde(skip_serializing_if = "Option::is_none")]
    session_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    confirmed: Option<bool>,
    #[serde(rename = "callKey")]
    #[serde(skip_serializing_if = "Option::is_none")]
    call_key: Option<String>,
}

impl NewSiteCall {
    /// Says nothing yet.
    pub fn new() -> Self {
        Self::default()
    }

    /// What the function takes, in the order in which it takes it. Leave it out for nothing.
    pub fn args(mut self, args: impl Into<Vec<Value>>) -> Self {
        self.args = Some(args.into());
        self
    }

    /// The browser whose logins it works with. It can be left out while only one that this key may
    /// use is online.
    pub fn browser_id(mut self, browser_id: impl Into<String>) -> Self {
        self.browser_id = Some(browser_id.into());
        self
    }

    /// The session to do it in, whose files the function finds. Without it, all calls of this key
    /// in a browser share a session, which ends ten minutes after the last one.
    pub fn session_id(mut self, session_id: impl Into<String>) -> Self {
        self.session_id = Some(session_id.into());
        self
    }

    /// Whether a person said yes to this call. It takes that to send something with a key that has
    /// to ask first.
    pub fn confirmed(mut self, confirmed: bool) -> Self {
        self.confirmed = Some(confirmed);
        self
    }

    /// A text of your own for this one call, such as a UUID, so that you can make it again when no
    /// answer came. For a day, a function that changes or sends something does so once for each
    /// key: while the first call goes on, the second waits for its answer, and after that it is
    /// refused with `AlreadyCalled`. After an error that says that nothing was done, the same key
    /// can be used again. What only reads takes no notice of it.
    pub fn call_key(mut self, call_key: impl Into<String>) -> Self {
        self.call_key = Some(call_key.into());
        self
    }
}

/// Which file is to come.
#[derive(Clone, Debug, Serialize)]
pub struct NewUpload {
    path: String,
    size: i64,
}

impl NewUpload {
    /// - `path`: Where the file is, such as `/prices/shoes.csv`.
    /// - `size`: How many bytes the file has, up to 1 GB.
    pub fn new(path: impl Into<String>, size: i64) -> Self {
        Self {
            path: path.into(),
            size,
        }
    }
}

/// What a table is to have in it.
#[derive(Clone, Debug, Serialize)]
pub struct UpsertedRows {
    path: String,
    key: Vec<String>,
    rows: Vec<Value>,
}

impl UpsertedRows {
    /// - `path`: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
    /// - `key`: The columns by which a row is known. Every row needs a value for each of them.
    /// - `rows`: The rows, each with its values by the names of their columns: a text, a number, a
    ///   yes or no, or null for nothing. Up to 10,000 at once.
    pub fn new(
        path: impl Into<String>,
        key: impl Into<Vec<String>>,
        rows: impl Into<Vec<Value>>,
    ) -> Self {
        Self {
            path: path.into(),
            key: key.into(),
            rows: rows.into(),
        }
    }
}

/// What came of a change to a table.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct ChangedRows {
    /// How many rows are new.
    pub added: i64,
    /// How many rows were there and are different now.
    pub updated: i64,
}

/// Rows of a table.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct FoundRows {
    /// The rows in the order of the file, each with its values by the names of their columns. All
    /// are texts, as they are in the file.
    pub rows: Vec<HashMap<String, String>>,
    /// Whether the table has more rows like these.
    pub more: bool,
}

/// A link of a page.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct ScrapedLink {
    /// Where it leads.
    pub url: String,
    /// What it says. It is empty when it says nothing.
    pub text: String,
}

/// What a page had to say. Bromate doesn’t keep it.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct ScrapedPage {
    /// The browser it was read in.
    #[serde(rename = "browserId")]
    pub browser_id: String,
    /// Where the page is, after the site sent the browser elsewhere.
    pub url: String,
    /// What the site answered with: `200`, or `404` with the page it has for that. `None` when it
    /// isn’t known, as for a page the browser had already.
    #[serde(rename = "statusCode")]
    pub status_code: Option<i64>,
    /// The title of the page. It is empty when it has none.
    pub title: String,
    /// What the page says it is about.
    pub description: Option<String>,
    /// The language the page says it is in, such as `en` or `pt-BR`.
    pub language: Option<String>,
    /// What the page says, as Markdown. Only there when it was asked for.
    pub markdown: Option<String>,
    /// What the page says, as HTML without scripts, styles and classes. Only there when it was
    /// asked for.
    pub html: Option<String>,
    /// The HTML of the page as it was when it was read, with everything in it. Only there when it
    /// was asked for.
    #[serde(rename = "rawHtml")]
    pub raw_html: Option<String>,
    /// Where the page leads to, each address once. Only there when it was asked for.
    pub links: Option<Vec<ScrapedLink>>,
    /// A picture of the whole page, as a JPEG in base64. Only there when it was asked for.
    pub screenshot: Option<String>,
}

/// A file of a session.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SessionFile {
    /// Where it is, such as `/prices/shoes.csv`.
    pub path: String,
    /// How many bytes it has.
    pub size: i64,
    /// When it was last written.
    #[serde(rename = "changedAt")]
    pub changed_at: Timestamp,
}

/// A site that functions are built in for.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct Site {
    /// What the site is called here.
    pub name: String,
    /// What people call it.
    pub title: String,
    /// What this key may do there. Each allows what comes before it as well: `None`, `Read`,
    /// `Change` what only the user sees, `Ask` to send something to others once a person said yes,
    /// and `Send`.
    pub access: SiteAccess,
}

/// What came of a call.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SiteAnswer {
    /// The browser it was done in.
    #[serde(rename = "browserId")]
    pub browser_id: String,
    /// The session it was done in. Files that the function saved are among its files.
    #[serde(rename = "sessionId")]
    pub session_id: String,
    /// What the function answered. For one that opens a page it is an object with its `url`, and
    /// the page stays open in the session.
    pub result: Value,
}

/// A function of a site.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SiteFunction {
    /// What the function is called.
    pub name: String,
    /// What it does at most: `Read`, `Change` what only the user sees, or `Send` something to
    /// others.
    pub level: SiteLevel,
    /// What it does.
    pub about: String,
    /// What goes into `args`, in this order.
    pub takes: Vec<SiteParameter>,
    /// The JSON Schema of `result`. An answer may have more than it says, as functions learn to
    /// tell more. Null: the function answers with nothing.
    pub answers: Option<Value>,
}

/// What a function takes at one place of `args`.
#[non_exhaustive]
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SiteParameter {
    /// What it is called.
    pub name: String,
    /// Whether it has to be given.
    pub required: bool,
    /// Its JSON Schema.
    pub schema: Value,
}

/// Where to put a file, in parts.
#[non_exhaustive]
#[derive(Clone, Deserialize, PartialEq)]
pub struct Upload {
    /// How many bytes of the file to put at each address. The last one gets the rest.
    #[serde(rename = "partSize")]
    pub part_size: i64,
    /// One address for each part, in order. They work for an hour.
    pub urls: Vec<String>,
}

impl fmt::Debug for Upload {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Upload")
            .field("part_size", &self.part_size)
            .field("urls", &format_args!("..."))
            .finish_non_exhaustive()
    }
}
