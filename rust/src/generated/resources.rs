// Made from the public API of Bromate. What is changed here is lost the next time.

use std::fmt;

use jiff::Timestamp;
use reqwest::Method;
use serde::de::IgnoredAny;

use super::data::{BrowserData, DownloadData, HandoffData, SessionData, SiteDescriptionData};
use super::types::{
    AskedRows, BrowserAccess, BrowserShared, BrowserUpdate, ChangedRows, FoundRows, HandoffStatus,
    NewHandoff, NewRows, NewScrape, NewSession, NewSiteCall, NewUpload, ScrapedPage, SessionFile,
    Site, SiteAccess, SiteAnswer, SiteFunction, Upload, UpsertedRows,
};
use crate::client::{Client, POLL_EVERY, path_of, query_of, unless_over};
use crate::{Error, FileContent, Page, Result};

impl Client {
    /// The browsers of the people in your workspace, with their logins.
    pub fn browsers(&self) -> Browsers<'_> {
        Browsers { client: self }
    }

    /// A session is a program’s time in a browser. What it does there goes over `cdp_url`.
    pub fn sessions(&self) -> Sessions<'_> {
        Sessions { client: self }
    }

    /// Functions that are built in for the sites you are signed in to, such as `gmail.list`.
    pub fn sites(&self) -> Sites<'_> {
        Sites { client: self }
    }

    /// Read a page.
    ///
    /// Opens the page in a tab of its own, reads it as the person sees it who uses the browser,
    /// with their logins, and closes the tab. While it goes on it counts as one of the key’s
    /// sessions.
    ///
    /// # Errors
    ///
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`PagesNotAllowed`](crate::ApiError::PagesNotAllowed): This key only calls functions of
    ///   sites, and doesn’t work in pages.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    /// - [`BrowserNeeded`](crate::ApiError::BrowserNeeded): No browser was given, and there isn’t
    ///   exactly one online that this key may use.
    /// - [`BrowserIsPrivate`](crate::ApiError::BrowserIsPrivate): The browser is private, so only
    ///   devices that were let in at the browser can work in it.
    /// - [`BrowserOffline`](crate::ApiError::BrowserOffline): The browser isn’t connected to
    ///   Bromate now.
    /// - [`PageNotRead`](crate::ApiError::PageNotRead): The browser couldn’t read the page.
    ///   `reason` says why.
    /// - [`TooManySessions`](crate::ApiError::TooManySessions): This key has as many sessions open
    ///   as it may.
    pub async fn scrape(&self, new_scrape: NewScrape) -> Result<ScrapedPage> {
        self.request_with(Method::POST, "/v1/scrape", &new_scrape)
            .await
    }
}

/// The browsers of the people in your workspace, with their logins.
#[derive(Clone, Copy, Debug)]
pub struct Browsers<'a> {
    client: &'a Client,
}

impl<'a> Browsers<'a> {
    /// List browsers.
    ///
    /// The browsers this key may use, whether they are online or not.
    pub async fn list(self) -> Result<Page<Browser>> {
        let page: Page<BrowserData> = self.client.request(Method::GET, "/v1/browsers").await?;
        Ok(page.map(|data| Browser::new(self.client, data)))
    }

    /// Get a browser.
    ///
    /// What it is called, whether it is online, and what you may do with it.
    ///
    /// # Errors
    ///
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    pub async fn get(self, id: &str) -> Result<Browser> {
        let path = path_of("/v1/browsers/{}", &[id])?;
        let data: BrowserData = self.client.request(Method::GET, &path).await?;
        Ok(Browser::new(self.client, data))
    }

    /// Rename or share a browser.
    ///
    /// Changes what is given, and leaves the rest. It takes `Manage` access.
    ///
    /// # Errors
    ///
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    pub async fn update(self, id: &str, browser_update: BrowserUpdate) -> Result<Browser> {
        let path = path_of("/v1/browsers/{}", &[id])?;
        let data: BrowserData = self
            .client
            .request_with(Method::PATCH, &path, &browser_update)
            .await?;
        Ok(Browser::new(self.client, data))
    }

    /// Remove a browser.
    ///
    /// Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect
    /// it again. It takes `Manage` access.
    ///
    /// # Errors
    ///
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    pub async fn remove(self, id: &str) -> Result<()> {
        let path = path_of("/v1/browsers/{}", &[id])?;
        self.client
            .request::<IgnoredAny>(Method::DELETE, &path)
            .await?;
        Ok(())
    }
}

/// A browser that is connected to Bromate.
#[non_exhaustive]
#[derive(Clone)]
pub struct Browser {
    /// The browser’s id.
    pub id: String,
    /// The member whose browser it is.
    pub owner_id: String,
    /// What its owner calls it, such as “Work laptop”.
    pub name: String,
    /// What the other members of the workspace may do with it. `None` keeps it to its owner.
    pub shared: Option<BrowserShared>,
    /// Whether it is connected to Bromate now.
    pub online: bool,
    /// Whether it is private: only devices that were let in at the browser see it and work in it.
    /// Its owner switches that in the extension.
    pub private: bool,
    /// When it was connected to Bromate first.
    pub created_at: Timestamp,
    /// When something about it changed last, such as its name or whether it is online.
    pub updated_at: Timestamp,
    /// What you may do with it: `View` is to look, `Control` to work in it too, and `Manage` to
    /// rename, share and remove it as well.
    pub access: BrowserAccess,
    client: Client,
}

impl Browser {
    fn new(client: &Client, data: BrowserData) -> Self {
        Self {
            id: data.id,
            owner_id: data.owner_id,
            name: data.name,
            shared: data.shared,
            online: data.online,
            private: data.private,
            created_at: data.created_at,
            updated_at: data.updated_at,
            access: data.access,
            client: client.clone(),
        }
    }

    /// Rename or share a browser.
    ///
    /// Changes what is given, and leaves the rest. It takes `Manage` access.
    ///
    /// # Errors
    ///
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    pub async fn update(&self, browser_update: BrowserUpdate) -> Result<Browser> {
        self.client
            .browsers()
            .update(&self.id, browser_update)
            .await
    }

    /// Remove a browser.
    ///
    /// Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect
    /// it again. It takes `Manage` access.
    ///
    /// # Errors
    ///
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    pub async fn remove(&self) -> Result<()> {
        self.client.browsers().remove(&self.id).await
    }
}

impl fmt::Debug for Browser {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Browser")
            .field("id", &self.id)
            .field("owner_id", &self.owner_id)
            .field("name", &self.name)
            .field("shared", &self.shared)
            .field("online", &self.online)
            .field("private", &self.private)
            .field("created_at", &self.created_at)
            .field("updated_at", &self.updated_at)
            .field("access", &self.access)
            .finish_non_exhaustive()
    }
}

/// A session is a program’s time in a browser. What it does there goes over `cdp_url`.
#[derive(Clone, Copy, Debug)]
pub struct Sessions<'a> {
    client: &'a Client,
}

impl<'a> Sessions<'a> {
    /// The files a program gets from pages: an invoice, an export, a picture.
    pub fn downloads(self) -> SessionsDownloads<'a> {
        SessionsDownloads {
            client: self.client,
        }
    }

    /// The files that an agent’s scripts work on in the session. A program puts some there before,
    /// and gets what came of it after.
    pub fn files(self) -> SessionsFiles<'a> {
        SessionsFiles {
            client: self.client,
        }
    }

    /// What a program needs a person for: a login, a captcha, a decision.
    pub fn handoffs(self) -> SessionsHandoffs<'a> {
        SessionsHandoffs {
            client: self.client,
        }
    }

    /// The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first
    /// row of a file has the names of its columns.
    pub fn tables(self) -> SessionsTables<'a> {
        SessionsTables {
            client: self.client,
        }
    }

    /// Start a session.
    ///
    /// Starts working in a browser. Connect to the `cdp_url` of the session, and open pages there.
    ///
    /// # Errors
    ///
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    /// - [`BrowserIsPrivate`](crate::ApiError::BrowserIsPrivate): The browser is private, so only
    ///   devices that were let in at the browser can work in it.
    /// - [`BrowserOffline`](crate::ApiError::BrowserOffline): The browser isn’t connected to
    ///   Bromate now.
    /// - [`TooManySessions`](crate::ApiError::TooManySessions): This key has as many sessions open
    ///   as it may.
    pub async fn create(self, new_session: NewSession) -> Result<Session> {
        let data: SessionData = self
            .client
            .request_with(Method::POST, "/v1/sessions", &new_session)
            .await?;
        Ok(Session::new(self.client, data))
    }

    /// List sessions.
    ///
    /// The sessions this key started that aren’t over.
    pub async fn list(self) -> Result<Page<Session>> {
        let page: Page<SessionData> = self.client.request(Method::GET, "/v1/sessions").await?;
        Ok(page.map(|data| Session::new(self.client, data)))
    }

    /// Get a session.
    ///
    /// Where to connect to it, and whether a program is there now.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn get(self, id: &str) -> Result<Session> {
        let path = path_of("/v1/sessions/{}", &[id])?;
        let data: SessionData = self.client.request(Method::GET, &path).await?;
        Ok(Session::new(self.client, data))
    }

    /// End a session.
    ///
    /// Closes the tabs it opened, and disconnects the program.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn end(self, id: &str) -> Result<()> {
        let path = path_of("/v1/sessions/{}", &[id])?;
        self.client
            .request::<IgnoredAny>(Method::DELETE, &path)
            .await?;
        Ok(())
    }
}

/// A program’s time in a browser, with the tabs it opened. It is over when it is ended, and
/// ten minutes after the program disconnected or an agent’s last script in it.
#[non_exhaustive]
#[derive(Clone)]
pub struct Session {
    /// The session’s id.
    pub id: String,
    /// The browser it is in.
    pub browser_id: String,
    /// What it is for, which the members of the workspace see.
    pub title: String,
    /// Whether a program is connected to it now.
    pub connected: bool,
    /// When it was started.
    pub created_at: Timestamp,
    /// What to connect to with `connect_over_cdp()` of Playwright, or `connect()` of Puppeteer.
    /// Whoever has it can use the browser until the session is over, so keep it to yourself.
    pub cdp_url: String,
    /// The page where members of the workspace watch the session, and take over.
    pub viewer_url: String,
    client: Client,
}

impl Session {
    fn new(client: &Client, data: SessionData) -> Self {
        Self {
            id: data.id,
            browser_id: data.browser_id,
            title: data.title,
            connected: data.connected,
            created_at: data.created_at,
            cdp_url: data.cdp_url,
            viewer_url: data.viewer_url,
            client: client.clone(),
        }
    }

    /// The files a program gets from pages: an invoice, an export, a picture.
    pub fn downloads(&self) -> SessionDownloads<'_> {
        SessionDownloads {
            client: &self.client,
            session_id: &self.id,
        }
    }

    /// The files that an agent’s scripts work on in the session. A program puts some there before,
    /// and gets what came of it after.
    pub fn files(&self) -> SessionFiles<'_> {
        SessionFiles {
            client: &self.client,
            session_id: &self.id,
        }
    }

    /// What a program needs a person for: a login, a captcha, a decision.
    pub fn handoffs(&self) -> SessionHandoffs<'_> {
        SessionHandoffs {
            client: &self.client,
            session_id: &self.id,
        }
    }

    /// The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first
    /// row of a file has the names of its columns.
    pub fn tables(&self) -> SessionTables<'_> {
        SessionTables {
            client: &self.client,
            session_id: &self.id,
        }
    }

    /// End a session.
    ///
    /// Closes the tabs it opened, and disconnects the program.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn end(&self) -> Result<()> {
        self.client.sessions().end(&self.id).await
    }

    /// Does `work`, and calls [`end()`](Self::end) after it, also when it failed. Being too
    /// late is no error.
    ///
    /// Nothing is called when this future is dropped before that. So put a time limit on what `work`
    /// does, and not on this.
    pub async fn scope<T, E: From<Error>>(
        self,
        work: impl AsyncFnOnce(&Self) -> Result<T, E>,
    ) -> Result<T, E> {
        let done = work(&self).await;
        let ended = unless_over(self.end().await);
        let done = done?;
        ended?;
        Ok(done)
    }
}

impl fmt::Debug for Session {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Session")
            .field("id", &self.id)
            .field("browser_id", &self.browser_id)
            .field("title", &self.title)
            .field("connected", &self.connected)
            .field("created_at", &self.created_at)
            .field("cdp_url", &format_args!("..."))
            .field("viewer_url", &self.viewer_url)
            .finish_non_exhaustive()
    }
}

/// The files a program gets from pages: an invoice, an export, a picture.
#[derive(Clone, Copy, Debug)]
pub struct SessionDownloads<'a> {
    client: &'a Client,
    session_id: &'a str,
}

impl SessionDownloads<'_> {
    /// List downloads.
    ///
    /// The files that pages of the session downloaded, newest first. A download is there once
    /// Bromate has its file, or it is clear that there won’t be one.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn list(self) -> Result<Page<Download>> {
        self.client
            .sessions()
            .downloads()
            .list(self.session_id)
            .await
    }

    /// Get a download.
    ///
    /// Whether there is a file, and where to get it.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`DownloadNotFound`](crate::ApiError::DownloadNotFound): There is no such download in
    ///   this session, or it isn’t over yet.
    pub async fn get(self, id: &str) -> Result<Download> {
        self.client
            .sessions()
            .downloads()
            .get(self.session_id, id)
            .await
    }
}

/// The files that an agent’s scripts work on in the session. A program puts some there before,
/// and gets what came of it after.
#[derive(Clone, Copy, Debug)]
pub struct SessionFiles<'a> {
    client: &'a Client,
    session_id: &'a str,
}

impl SessionFiles<'_> {
    /// List files.
    ///
    /// The files of the session, in all of its folders, up to 10,000. What pages downloaded is in
    /// the session’s downloads.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn list(self) -> Result<Page<SessionFile>> {
        self.client.sessions().files().list(self.session_id).await
    }

    /// Read a file.
    ///
    /// Answers with what is in the file.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileNotFound`](crate::ApiError::FileNotFound): There is no such file in this session.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn read(self, path: &str) -> Result<Vec<u8>> {
        self.client
            .sessions()
            .files()
            .read(self.session_id, path)
            .await
    }

    /// Write a file.
    ///
    /// Makes the file, with the folders it is in, or replaces what is in it. The file can have up
    /// to 1 GB: a large one is sent in parts.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn write(self, path: &str, data: impl Into<FileContent>) -> Result<()> {
        self.client
            .sessions()
            .files()
            .write(self.session_id, path, data)
            .await
    }

    /// Make an upload.
    ///
    /// Answers with where to put a file of up to 1 GB, in parts. Send each part with `PUT`, in any
    /// order. The file is there once the last of them was answered. The addresses need no key, so
    /// you can give them to whoever has the file: a web page, or `curl -T`.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn create_upload(self, new_upload: NewUpload) -> Result<Upload> {
        self.client
            .sessions()
            .files()
            .create_upload(self.session_id, new_upload)
            .await
    }

    /// Delete a file.
    ///
    /// Deletes the file, or a folder with all that is in it.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileNotFound`](crate::ApiError::FileNotFound): There is no such file in this session.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn remove(self, path: &str) -> Result<()> {
        self.client
            .sessions()
            .files()
            .remove(self.session_id, path)
            .await
    }
}

/// What a program needs a person for: a login, a captcha, a decision.
#[derive(Clone, Copy, Debug)]
pub struct SessionHandoffs<'a> {
    client: &'a Client,
    session_id: &'a str,
}

impl SessionHandoffs<'_> {
    /// Ask a person for help.
    ///
    /// Asks the members of the workspace to do something in the page the program used last. Stay
    /// connected, and wait for the answer. A session has one handoff at a time: another one ends
    /// the one before.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`NoPage`](crate::ApiError::NoPage): No program is connected to the session, or it has no
    ///   page open.
    pub async fn create(self, new_handoff: NewHandoff) -> Result<Handoff> {
        self.client
            .sessions()
            .handoffs()
            .create(self.session_id, new_handoff)
            .await
    }

    /// Get a handoff.
    ///
    /// What came of it so far.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`HandoffNotFound`](crate::ApiError::HandoffNotFound): Nothing was asked with this id in
    ///   this session.
    pub async fn get(self, id: &str) -> Result<Handoff> {
        self.client
            .sessions()
            .handoffs()
            .get(self.session_id, id)
            .await
    }
}

/// The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first
/// row of a file has the names of its columns.
#[derive(Clone, Copy, Debug)]
pub struct SessionTables<'a> {
    client: &'a Client,
    session_id: &'a str,
}

impl SessionTables<'_> {
    /// Add rows.
    ///
    /// Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column
    /// that is new goes behind the others. What others write at the same time isn’t lost.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn append(self, new_rows: NewRows) -> Result<ChangedRows> {
        self.client
            .sessions()
            .tables()
            .append(self.session_id, new_rows)
            .await
    }

    /// Find rows.
    ///
    /// Answers with the rows of a CSV or TSV file, or only with those that have the values you ask
    /// for, up to 10,000. For all of a longer table, read the file.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileNotFound`](crate::ApiError::FileNotFound): There is no such file in this session.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn rows(self, asked_rows: AskedRows) -> Result<FoundRows> {
        self.client
            .sessions()
            .tables()
            .rows(self.session_id, asked_rows)
            .await
    }

    /// Change or add rows.
    ///
    /// Changes the rows that have the same values in the `key` columns, and adds those that aren’t
    /// there. Columns you leave out stay as they are. Doing it twice adds nothing twice.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn upsert(self, upserted_rows: UpsertedRows) -> Result<ChangedRows> {
        self.client
            .sessions()
            .tables()
            .upsert(self.session_id, upserted_rows)
            .await
    }
}

/// The files a program gets from pages: an invoice, an export, a picture.
#[derive(Clone, Copy, Debug)]
pub struct SessionsDownloads<'a> {
    client: &'a Client,
}

impl<'a> SessionsDownloads<'a> {
    /// List downloads.
    ///
    /// The files that pages of the session downloaded, newest first. A download is there once
    /// Bromate has its file, or it is clear that there won’t be one.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn list(self, session_id: &str) -> Result<Page<Download>> {
        let path = path_of("/v1/sessions/{}/downloads", &[session_id])?;
        let page: Page<DownloadData> = self.client.request(Method::GET, &path).await?;
        Ok(page.map(Download::new))
    }

    /// Get a download.
    ///
    /// Whether there is a file, and where to get it.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`DownloadNotFound`](crate::ApiError::DownloadNotFound): There is no such download in
    ///   this session, or it isn’t over yet.
    pub async fn get(self, session_id: &str, id: &str) -> Result<Download> {
        let path = path_of("/v1/sessions/{}/downloads/{}", &[session_id, id])?;
        let data: DownloadData = self.client.request(Method::GET, &path).await?;
        Ok(Download::new(data))
    }
}

/// A file that a page of a session downloaded.
#[non_exhaustive]
#[derive(Clone)]
pub struct Download {
    /// The download’s id. Chrome calls it the guid, in its events about the download.
    pub id: String,
    /// What the site calls the file.
    pub filename: String,
    /// How many bytes it has. `None` without a file.
    pub size: Option<i64>,
    /// Where to get the file, without a key, for an hour. Get the download again for a new one.
    /// `None` without a file, and 30 days after it was downloaded.
    pub url: Option<String>,
    /// Why there is no file, for a person to read. `None` when there is one.
    pub problem: Option<String>,
    /// When it was downloaded.
    pub created_at: Timestamp,
}

impl Download {
    fn new(data: DownloadData) -> Self {
        Self {
            id: data.id,
            filename: data.filename,
            size: data.size,
            url: data.url,
            problem: data.problem,
            created_at: data.created_at,
        }
    }
}

impl fmt::Debug for Download {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Download")
            .field("id", &self.id)
            .field("filename", &self.filename)
            .field("size", &self.size)
            .field("url", &format_args!("..."))
            .field("problem", &self.problem)
            .field("created_at", &self.created_at)
            .finish_non_exhaustive()
    }
}

/// The files that an agent’s scripts work on in the session. A program puts some there before,
/// and gets what came of it after.
#[derive(Clone, Copy, Debug)]
pub struct SessionsFiles<'a> {
    client: &'a Client,
}

impl<'a> SessionsFiles<'a> {
    /// List files.
    ///
    /// The files of the session, in all of its folders, up to 10,000. What pages downloaded is in
    /// the session’s downloads.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    pub async fn list(self, session_id: &str) -> Result<Page<SessionFile>> {
        let path = path_of("/v1/sessions/{}/files", &[session_id])?;
        self.client.request(Method::GET, &path).await
    }

    /// Read a file.
    ///
    /// Answers with what is in the file.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileNotFound`](crate::ApiError::FileNotFound): There is no such file in this session.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn read(self, session_id: &str, path: &str) -> Result<Vec<u8>> {
        let query = query_of(&[("path", path)]);
        let path = path_of("/v1/sessions/{}/files/content", &[session_id])? + &query;
        self.client.download(Method::GET, &path).await
    }

    /// Write a file.
    ///
    /// Makes the file, with the folders it is in, or replaces what is in it. The file can have up
    /// to 1 GB: a large one is sent in parts.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn write(
        self,
        session_id: &str,
        path: &str,
        data: impl Into<FileContent>,
    ) -> Result<()> {
        let query = query_of(&[("path", path)]);
        let address = path_of("/v1/sessions/{}/files/content", &[session_id])? + &query;
        let create_upload = async |size| {
            let new_upload = NewUpload::new(path, size);
            self.create_upload(session_id, new_upload).await
        };
        self.client
            .write(&address, data.into(), create_upload)
            .await
    }

    /// Make an upload.
    ///
    /// Answers with where to put a file of up to 1 GB, in parts. Send each part with `PUT`, in any
    /// order. The file is there once the last of them was answered. The addresses need no key, so
    /// you can give them to whoever has the file: a web page, or `curl -T`.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn create_upload(self, session_id: &str, new_upload: NewUpload) -> Result<Upload> {
        let path = path_of("/v1/sessions/{}/files/uploads", &[session_id])?;
        self.client
            .request_repeatable(Method::POST, &path, &new_upload)
            .await
    }

    /// Delete a file.
    ///
    /// Deletes the file, or a folder with all that is in it.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileNotFound`](crate::ApiError::FileNotFound): There is no such file in this session.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn remove(self, session_id: &str, path: &str) -> Result<()> {
        let query = query_of(&[("path", path)]);
        let path = path_of("/v1/sessions/{}/files/content", &[session_id])? + &query;
        self.client
            .request::<IgnoredAny>(Method::DELETE, &path)
            .await?;
        Ok(())
    }
}

/// What a program needs a person for: a login, a captcha, a decision.
#[derive(Clone, Copy, Debug)]
pub struct SessionsHandoffs<'a> {
    client: &'a Client,
}

impl<'a> SessionsHandoffs<'a> {
    /// Ask a person for help.
    ///
    /// Asks the members of the workspace to do something in the page the program used last. Stay
    /// connected, and wait for the answer. A session has one handoff at a time: another one ends
    /// the one before.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`NoPage`](crate::ApiError::NoPage): No program is connected to the session, or it has no
    ///   page open.
    pub async fn create(self, session_id: &str, new_handoff: NewHandoff) -> Result<Handoff> {
        let path = path_of("/v1/sessions/{}/handoffs", &[session_id])?;
        let data: HandoffData = self
            .client
            .request_with(Method::POST, &path, &new_handoff)
            .await?;
        Ok(Handoff::new(self.client, session_id, data))
    }

    /// Get a handoff.
    ///
    /// What came of it so far.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`HandoffNotFound`](crate::ApiError::HandoffNotFound): Nothing was asked with this id in
    ///   this session.
    pub async fn get(self, session_id: &str, id: &str) -> Result<Handoff> {
        let path = path_of("/v1/sessions/{}/handoffs/{}", &[session_id, id])?;
        let data: HandoffData = self.client.request(Method::GET, &path).await?;
        Ok(Handoff::new(self.client, session_id, data))
    }
}

/// Something a program needs a person for, in the page it is in.
#[non_exhaustive]
#[derive(Clone)]
pub struct Handoff {
    /// The handoff’s id.
    pub id: String,
    /// `Waiting` until someone says that it is `Done`, or `Declined`. `Expired` when nobody did
    /// within ten minutes, or the program disconnected.
    pub status: HandoffStatus,
    /// What the person said about it.
    pub reason: Option<String>,
    client: Client,
    session_id: String,
}

impl Handoff {
    fn new(client: &Client, session_id: &str, data: HandoffData) -> Self {
        Self {
            id: data.id,
            status: data.status,
            reason: data.reason,
            client: client.clone(),
            session_id: session_id.to_owned(),
        }
    }

    /// Waits while its `status` is `Waiting`, and answers with it as it is then.
    pub async fn wait(&self) -> Result<Self> {
        if self.status != HandoffStatus::Waiting {
            return Ok(self.clone());
        }
        loop {
            let handoff = self
                .client
                .sessions()
                .handoffs()
                .get(&self.session_id, &self.id)
                .await?;
            if handoff.status != HandoffStatus::Waiting {
                return Ok(handoff);
            }
            tokio::time::sleep(POLL_EVERY).await;
        }
    }
}

impl fmt::Debug for Handoff {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Handoff")
            .field("id", &self.id)
            .field("status", &self.status)
            .field("reason", &self.reason)
            .finish_non_exhaustive()
    }
}

/// The rows of CSV and TSV files, among the files of the session or in `/workspace`. The first
/// row of a file has the names of its columns.
#[derive(Clone, Copy, Debug)]
pub struct SessionsTables<'a> {
    client: &'a Client,
}

impl<'a> SessionsTables<'a> {
    /// Add rows.
    ///
    /// Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column
    /// that is new goes behind the others. What others write at the same time isn’t lost.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn append(self, session_id: &str, new_rows: NewRows) -> Result<ChangedRows> {
        let path = path_of("/v1/sessions/{}/tables/rows", &[session_id])?;
        self.client
            .request_with(Method::POST, &path, &new_rows)
            .await
    }

    /// Find rows.
    ///
    /// Answers with the rows of a CSV or TSV file, or only with those that have the values you ask
    /// for, up to 10,000. For all of a longer table, read the file.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileNotFound`](crate::ApiError::FileNotFound): There is no such file in this session.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn rows(self, session_id: &str, asked_rows: AskedRows) -> Result<FoundRows> {
        let path = path_of("/v1/sessions/{}/tables/query", &[session_id])?;
        self.client
            .request_repeatable(Method::POST, &path, &asked_rows)
            .await
    }

    /// Change or add rows.
    ///
    /// Changes the rows that have the same values in the `key` columns, and adds those that aren’t
    /// there. Columns you leave out stay as they are. Doing it twice adds nothing twice.
    ///
    /// # Errors
    ///
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`FileRefused`](crate::ApiError::FileRefused): This can’t be done with the file. `reason`
    ///   says why.
    pub async fn upsert(
        self,
        session_id: &str,
        upserted_rows: UpsertedRows,
    ) -> Result<ChangedRows> {
        let path = path_of("/v1/sessions/{}/tables/rows", &[session_id])?;
        self.client
            .request_with(Method::PUT, &path, &upserted_rows)
            .await
    }
}

/// Functions that are built in for the sites you are signed in to, such as `gmail.list`.
#[derive(Clone, Copy, Debug)]
pub struct Sites<'a> {
    client: &'a Client,
}

impl<'a> Sites<'a> {
    /// List sites.
    ///
    /// The sites that functions are built in for, with what this key may do on each.
    pub async fn list(self) -> Result<Page<Site>> {
        self.client.request(Method::GET, "/v1/sites").await
    }

    /// Get a site.
    ///
    /// A site with its functions: what each does, and the JSON Schemas of what it takes and of
    /// what it answers with.
    ///
    /// # Errors
    ///
    /// - [`SiteFunctionNotFound`](crate::ApiError::SiteFunctionNotFound): There is no such site,
    ///   or it has no such function. `message` has the names there are.
    pub async fn get(self, site: &str) -> Result<SiteDescription> {
        let path = path_of("/v1/sites/{}", &[site])?;
        let data: SiteDescriptionData = self.client.request(Method::GET, &path).await?;
        Ok(SiteDescription::new(data))
    }

    /// Call a function of a site.
    ///
    /// Does one thing on a site as the person who uses the browser, with their login there, and
    /// answers with what came of it. The browser asks the site as the site’s own pages do. It
    /// needs no session first.
    ///
    /// # Errors
    ///
    /// - [`WrongArguments`](crate::ApiError::WrongArguments): The function doesn’t take what is in
    ///   `args`. `message` says why.
    /// - [`NotAllowed`](crate::ApiError::NotAllowed): You see the browser, and may not do this
    ///   with it.
    /// - [`SiteNotAllowed`](crate::ApiError::SiteNotAllowed): This key may not do that on the
    ///   site.
    /// - [`SiteFunctionNotFound`](crate::ApiError::SiteFunctionNotFound): There is no such site,
    ///   or it has no such function. `message` has the names there are.
    /// - [`BrowserNotFound`](crate::ApiError::BrowserNotFound): There is no such browser, or you
    ///   don’t see it.
    /// - [`SessionNotFound`](crate::ApiError::SessionNotFound): The session is over, or another
    ///   key opened it.
    /// - [`BrowserNeeded`](crate::ApiError::BrowserNeeded): No browser was given, and there isn’t
    ///   exactly one online that this key may use.
    /// - [`BrowserIsPrivate`](crate::ApiError::BrowserIsPrivate): The browser is private, so only
    ///   devices that were let in at the browser can work in it.
    /// - [`BrowserOffline`](crate::ApiError::BrowserOffline): The browser isn’t connected to
    ///   Bromate now.
    /// - [`SessionInUse`](crate::ApiError::SessionInUse): A program is connected to the session
    ///   over CDP.
    /// - [`NotSignedIn`](crate::ApiError::NotSignedIn): Nobody is signed in to the site in this
    ///   browser.
    /// - [`CallStopped`](crate::ApiError::CallStopped): A person stopped it or works there now, it
    ///   took too long, or the browser went away. Nothing was sent or changed.
    /// - [`AlreadyCalled`](crate::ApiError::AlreadyCalled): A call with the same `call_key` was
    ///   made before, and did what it was to do. Nothing was done this time.
    /// - [`MaybeSent`](crate::ApiError::MaybeSent): It isn’t known whether the site did it. Don’t
    ///   send this again before you looked, or it may be done twice.
    /// - [`NeedsConfirmation`](crate::ApiError::NeedsConfirmation): It would send something, and
    ///   this key has to ask a person first. Nothing was sent. After a yes, send the same again
    ///   with `confirmed`.
    /// - [`TooManySessions`](crate::ApiError::TooManySessions): This key has as many sessions open
    ///   as it may.
    /// - [`SiteFailed`](crate::ApiError::SiteFailed): The site refused, or answered with something
    ///   else than expected.
    pub async fn call(
        self,
        site: &str,
        name: &str,
        new_site_call: NewSiteCall,
    ) -> Result<SiteAnswer> {
        let path = path_of("/v1/sites/{}/{}", &[site, name])?;
        self.client
            .request_patiently(Method::POST, &path, &new_site_call)
            .await
    }
}

/// A site with its functions.
#[non_exhaustive]
#[derive(Clone)]
pub struct SiteDescription {
    /// What the site is called here.
    pub name: String,
    /// What people call it.
    pub title: String,
    /// What this key may do there. Each allows what comes before it as well: `None`, `Read`,
    /// `Change` what only the user sees, `Ask` to send something to others once a person said yes,
    /// and `Send`.
    pub access: SiteAccess,
    /// What is true of all of its functions, such as how things are called there.
    pub about: String,
    /// Its functions.
    pub functions: Vec<SiteFunction>,
}

impl SiteDescription {
    fn new(data: SiteDescriptionData) -> Self {
        Self {
            name: data.name,
            title: data.title,
            access: data.access,
            about: data.about,
            functions: data.functions,
        }
    }
}

impl fmt::Debug for SiteDescription {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("SiteDescription")
            .field("name", &self.name)
            .field("title", &self.title)
            .field("access", &self.access)
            .field("about", &self.about)
            .field("functions", &self.functions)
            .finish_non_exhaustive()
    }
}
