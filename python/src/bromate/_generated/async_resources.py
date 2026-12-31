# Made from the public API of Bromate. What is changed here is lost the next time.

from __future__ import annotations
from collections.abc import Mapping, Sequence
from types import TracebackType
from typing import Any, Literal
from .._connection import (
    AsyncClient,
    AsyncConnection,
    FileContent,
    Omit,
    async_wait_while,
    given,
    omit,
    path_of,
    query_of,
)
from .._errors import ApiError
from .._model import Page
from .types import (
    BrowserData,
    SessionData,
    DownloadData,
    HandoffData,
    SiteDescriptionData,
    ChangedRows,
    FoundRows,
    ScrapedPage,
    SessionFile,
    Site,
    SiteAnswer,
    Upload,
)


class AsyncBromate(AsyncClient):
    """Work in the browsers of the people in your workspace, from your own programs.

    Every call is awaited.
    """

    @property
    def browsers(self) -> AsyncBrowsers:
        """The browsers of the people in your workspace, with their logins."""
        return AsyncBrowsers(self._connection)

    @property
    def sessions(self) -> AsyncSessions:
        """A session is a program’s time in a browser. What it does there goes over `cdp_url`."""
        return AsyncSessions(self._connection)

    @property
    def sites(self) -> AsyncSites:
        """Functions that are built in for the sites you are signed in to, such as `gmail.list`."""
        return AsyncSites(self._connection)

    async def scrape(
        self,
        *,
        url: str,
        browser_id: str | Omit = omit,
        formats: list[Literal["markdown", "html", "rawHtml", "links", "screenshot"]] | Omit = omit,
        only_main_content: bool | Omit = omit,
        wait_for: str | Omit = omit,
        timeout: int | Omit = omit,
        request_timeout: float | None = None,
    ) -> ScrapedPage:
        """Read a page.

        Opens the page in a tab of its own, reads it as the person sees it who uses the
        browser, with their logins, and closes the tab. While it goes on it counts as one of
        the key’s sessions.

        Args:
            url: The page to read, with `https://` or `http://`.
            browser_id: The browser to read it in. It can be left out while only one that this
                key may use is online.
            formats: What to answer with: `"markdown"`, which it is when nothing is said,
                `"html"` without what isn’t content, `"rawHtml"` as the page has it, the
                `"links"` of the page, and a `"screenshot"` of all of it.
            only_main_content: Whether `markdown` and `html` leave out what is around the
                content, such as menus and footers. It is `True` when nothing is said.
            wait_for: What has to be in the page before it is read, as a selector of
                Playwright: `.price`, or `text=In stock`.
            timeout: How long it may take, in milliseconds. It is 30000 when nothing is said,
                and 50000 at most.
            request_timeout: How many seconds Bromate may take to answer, instead of what the
                client has.

        Raises:
            NotAllowedError: You see the browser, and may not do this with it.
            PagesNotAllowedError: This key only calls functions of sites, and doesn’t work in
                pages.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
            BrowserNeededError: No browser was given, and there isn’t exactly one online that
                this key may use.
            BrowserIsPrivateError: The browser is private, so only devices that were let in at
                the browser can work in it.
            BrowserOfflineError: The browser isn’t connected to Bromate now.
            PageNotReadError: The browser couldn’t read the page. `reason` says why.
            TooManySessionsError: This key has as many sessions open as it may.
        """
        data = await self._connection.request(
            "POST",
            "/v1/scrape",
            body=given(
                {
                    "url": url,
                    "browserId": browser_id,
                    "formats": formats,
                    "onlyMainContent": only_main_content,
                    "waitFor": wait_for,
                    "timeout": timeout,
                }
            ),
            timeout=request_timeout,
        )
        return ScrapedPage(data)


class AsyncBrowsers:
    """The browsers of the people in your workspace, with their logins."""

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def list(self, *, timeout: float | None = None) -> Page[AsyncBrowser]:
        """List browsers.

        The browsers this key may use, whether they are online or not.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.
        """
        data = await self._connection.request("GET", "/v1/browsers", timeout=timeout)
        return Page([AsyncBrowser(self._connection, each) for each in data["data"]])

    async def get(self, id: str, /, *, timeout: float | None = None) -> AsyncBrowser:
        """Get a browser.

        What it is called, whether it is online, and what you may do with it.

        Args:
            id: The browser’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            BrowserNotFoundError: There is no such browser, or you don’t see it.
        """
        data = await self._connection.request(
            "GET", path_of("/v1/browsers/{}", id), timeout=timeout
        )
        return AsyncBrowser(self._connection, data)

    async def update(
        self,
        id: str,
        /,
        *,
        name: str | Omit = omit,
        shared: Literal["view", "control"] | None | Omit = omit,
        timeout: float | None = None,
    ) -> AsyncBrowser:
        """Rename or share a browser.

        Changes what is given, and leaves the rest. It takes `manage` access.

        Args:
            id: The browser’s id.
            name: What to call it, in up to 100 characters.
            shared: What the other members of the workspace may do with it. `None` keeps it to
                its owner.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            NotAllowedError: You see the browser, and may not do this with it.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
        """
        data = await self._connection.request(
            "PATCH",
            path_of("/v1/browsers/{}", id),
            body=given({"name": name, "shared": shared}),
            timeout=timeout,
        )
        return AsyncBrowser(self._connection, data)

    async def remove(self, id: str, /, *, timeout: float | None = None) -> None:
        """Remove a browser.

        Disconnects it from Bromate. The browser itself stays as it is, and its owner can
        connect it again. It takes `manage` access.

        Args:
            id: The browser’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            NotAllowedError: You see the browser, and may not do this with it.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
        """
        await self._connection.request("DELETE", path_of("/v1/browsers/{}", id), timeout=timeout)


class AsyncBrowser(BrowserData):
    """A browser that is connected to Bromate."""

    def __init__(self, connection: AsyncConnection, data: dict[str, Any]) -> None:
        super().__init__(data)
        self._connection = connection

    async def update(
        self,
        *,
        name: str | Omit = omit,
        shared: Literal["view", "control"] | None | Omit = omit,
        timeout: float | None = None,
    ) -> AsyncBrowser:
        """Rename or share a browser.

        Changes what is given, and leaves the rest. It takes `manage` access.

        Args:
            name: What to call it, in up to 100 characters.
            shared: What the other members of the workspace may do with it. `None` keeps it to
                its owner.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            NotAllowedError: You see the browser, and may not do this with it.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
        """
        return await AsyncBrowsers(self._connection).update(
            self.id, name=name, shared=shared, timeout=timeout
        )

    async def remove(self, *, timeout: float | None = None) -> None:
        """Remove a browser.

        Disconnects it from Bromate. The browser itself stays as it is, and its owner can
        connect it again. It takes `manage` access.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            NotAllowedError: You see the browser, and may not do this with it.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
        """
        await AsyncBrowsers(self._connection).remove(self.id, timeout=timeout)


class AsyncSessions:
    """A session is a program’s time in a browser. What it does there goes over `cdp_url`."""

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    @property
    def downloads(self) -> AsyncSessionsDownloads:
        """The files a program gets from pages: an invoice, an export, a picture."""
        return AsyncSessionsDownloads(self._connection)

    @property
    def files(self) -> AsyncSessionsFiles:
        """The files that an agent’s scripts work on in the session. A program puts some there
        before, and gets what came of it after.
        """
        return AsyncSessionsFiles(self._connection)

    @property
    def handoffs(self) -> AsyncSessionsHandoffs:
        """What a program needs a person for: a login, a captcha, a decision."""
        return AsyncSessionsHandoffs(self._connection)

    @property
    def tables(self) -> AsyncSessionsTables:
        """The rows of CSV and TSV files, among the files of the session or in `/workspace`. The
        first row of a file has the names of its columns.
        """
        return AsyncSessionsTables(self._connection)

    async def create(
        self, *, browser_id: str, title: str | Omit = omit, timeout: float | None = None
    ) -> AsyncSession:
        """Start a session.

        Starts working in a browser. Connect to the `cdp_url` of the session, and open pages
        there.

        Args:
            browser_id: The browser to work in.
            title: What it is for, in up to 100 characters. The members of the workspace see
                it.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            NotAllowedError: You see the browser, and may not do this with it.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
            BrowserIsPrivateError: The browser is private, so only devices that were let in at
                the browser can work in it.
            BrowserOfflineError: The browser isn’t connected to Bromate now.
            TooManySessionsError: This key has as many sessions open as it may.
        """
        data = await self._connection.request(
            "POST",
            "/v1/sessions",
            body=given({"browserId": browser_id, "title": title}),
            timeout=timeout,
        )
        return AsyncSession(self._connection, data)

    async def list(self, *, timeout: float | None = None) -> Page[AsyncSession]:
        """List sessions.

        The sessions this key started that aren’t over.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.
        """
        data = await self._connection.request("GET", "/v1/sessions", timeout=timeout)
        return Page([AsyncSession(self._connection, each) for each in data["data"]])

    async def get(self, id: str, /, *, timeout: float | None = None) -> AsyncSession:
        """Get a session.

        Where to connect to it, and whether a program is there now.

        Args:
            id: The session’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        data = await self._connection.request(
            "GET", path_of("/v1/sessions/{}", id), timeout=timeout
        )
        return AsyncSession(self._connection, data)

    async def end(self, id: str, /, *, timeout: float | None = None) -> None:
        """End a session.

        Closes the tabs it opened, and disconnects the program.

        Args:
            id: The session’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        await self._connection.request("DELETE", path_of("/v1/sessions/{}", id), timeout=timeout)


class AsyncSession(SessionData):
    """A program’s time in a browser, with the tabs it opened. It is over when it is ended,
    and ten minutes after the program disconnected or an agent’s last script in it.
    """

    def __init__(self, connection: AsyncConnection, data: dict[str, Any]) -> None:
        super().__init__(data)
        self._connection = connection

    @property
    def downloads(self) -> AsyncSessionDownloads:
        """The files a program gets from pages: an invoice, an export, a picture."""
        return AsyncSessionDownloads(self._connection, self.id)

    @property
    def files(self) -> AsyncSessionFiles:
        """The files that an agent’s scripts work on in the session. A program puts some there
        before, and gets what came of it after.
        """
        return AsyncSessionFiles(self._connection, self.id)

    @property
    def handoffs(self) -> AsyncSessionHandoffs:
        """What a program needs a person for: a login, a captcha, a decision."""
        return AsyncSessionHandoffs(self._connection, self.id)

    @property
    def tables(self) -> AsyncSessionTables:
        """The rows of CSV and TSV files, among the files of the session or in `/workspace`. The
        first row of a file has the names of its columns.
        """
        return AsyncSessionTables(self._connection, self.id)

    async def end(self, *, timeout: float | None = None) -> None:
        """End a session.

        Closes the tabs it opened, and disconnects the program.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        await AsyncSessions(self._connection).end(self.id, timeout=timeout)

    async def __aenter__(self) -> AsyncSession:
        return self

    async def __aexit__(
        self,
        kind: type[BaseException] | None,
        error: BaseException | None,
        trace: TracebackType | None,
    ) -> None:
        """Calls `end()` at the end of the block. Being too late is no error."""
        try:
            await self.end()
        except ApiError as problem:
            if problem.status != 404:
                raise


class AsyncSessionDownloads:
    """The files a program gets from pages: an invoice, an export, a picture."""

    def __init__(self, connection: AsyncConnection, session_id: str) -> None:
        self._connection = connection
        self._session_id = session_id

    async def list(self, *, timeout: float | None = None) -> Page[AsyncDownload]:
        """List downloads.

        The files that pages of the session downloaded, newest first. A download is there once
        Bromate has its file, or it is clear that there won’t be one.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        return await AsyncSessionsDownloads(self._connection).list(
            self._session_id, timeout=timeout
        )

    async def get(self, id: str, /, *, timeout: float | None = None) -> AsyncDownload:
        """Get a download.

        Whether there is a file, and where to get it.

        Args:
            id: The download’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            DownloadNotFoundError: There is no such download in this session, or it isn’t over
                yet.
        """
        return await AsyncSessionsDownloads(self._connection).get(
            self._session_id, id, timeout=timeout
        )


class AsyncSessionFiles:
    """The files that an agent’s scripts work on in the session. A program puts some there
    before, and gets what came of it after.
    """

    def __init__(self, connection: AsyncConnection, session_id: str) -> None:
        self._connection = connection
        self._session_id = session_id

    async def list(self, *, timeout: float | None = None) -> Page[SessionFile]:
        """List files.

        The files of the session, in all of its folders, up to 10,000. What pages downloaded is
        in the session’s downloads.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        return await AsyncSessionsFiles(self._connection).list(self._session_id, timeout=timeout)

    async def read(self, path: str, /, *, timeout: float | None = None) -> bytes:
        """Read a file.

        Answers with what is in the file.

        Args:
            path: Where the file is, such as `/prices/shoes.csv`.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            BromateFileNotFoundError: There is no such file in this session.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        return await AsyncSessionsFiles(self._connection).read(
            self._session_id, path, timeout=timeout
        )

    async def write(self, path: str, data: FileContent, /, *, timeout: float | None = None) -> None:
        """Write a file.

        Makes the file, with the folders it is in, or replaces what is in it. The file can have
        up to 1 GB: a large one is sent in parts.

        Args:
            path: Where the file is, such as `/prices/shoes.csv`.
            data: What is to be in it. A text is written as UTF-8. A file on the disk that is
                open as `"rb"` is read while it is sent, from its beginning.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        await AsyncSessionsFiles(self._connection).write(
            self._session_id, path, data, timeout=timeout
        )

    async def create_upload(self, *, path: str, size: int, timeout: float | None = None) -> Upload:
        """Make an upload.

        Answers with where to put a file of up to 1 GB, in parts. Send each part with `PUT`, in
        any order. The file is there once the last of them was answered. The addresses need no
        key, so you can give them to whoever has the file: a web page, or `curl -T`.

        Args:
            path: Where the file is, such as `/prices/shoes.csv`.
            size: How many bytes the file has, up to 1 GB.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        return await AsyncSessionsFiles(self._connection).create_upload(
            self._session_id, path=path, size=size, timeout=timeout
        )

    async def remove(self, path: str, /, *, timeout: float | None = None) -> None:
        """Delete a file.

        Deletes the file, or a folder with all that is in it.

        Args:
            path: Where the file is, such as `/prices/shoes.csv`.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            BromateFileNotFoundError: There is no such file in this session.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        await AsyncSessionsFiles(self._connection).remove(self._session_id, path, timeout=timeout)


class AsyncSessionHandoffs:
    """What a program needs a person for: a login, a captcha, a decision."""

    def __init__(self, connection: AsyncConnection, session_id: str) -> None:
        self._connection = connection
        self._session_id = session_id

    async def create(self, *, message: str, timeout: float | None = None) -> AsyncHandoff:
        """Ask a person for help.

        Asks the members of the workspace to do something in the page the program used last.
        Stay connected, and wait for the answer. A session has one handoff at a time: another
        one ends the one before.

        Args:
            message: What is to be done, for the person who reads it, such as “Sign in to your
                bank”. It has up to 1,000 characters.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            NoPageError: No program is connected to the session, or it has no page open.
        """
        return await AsyncSessionsHandoffs(self._connection).create(
            self._session_id, message=message, timeout=timeout
        )

    async def get(self, id: str, /, *, timeout: float | None = None) -> AsyncHandoff:
        """Get a handoff.

        What came of it so far.

        Args:
            id: The handoff’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            HandoffNotFoundError: Nothing was asked with this id in this session.
        """
        return await AsyncSessionsHandoffs(self._connection).get(
            self._session_id, id, timeout=timeout
        )


class AsyncSessionTables:
    """The rows of CSV and TSV files, among the files of the session or in `/workspace`. The
    first row of a file has the names of its columns.
    """

    def __init__(self, connection: AsyncConnection, session_id: str) -> None:
        self._connection = connection
        self._session_id = session_id

    async def append(
        self,
        *,
        path: str,
        rows: Sequence[Mapping[str, str | float | bool | None]],
        timeout: float | None = None,
    ) -> ChangedRows:
        """Add rows.

        Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A
        column that is new goes behind the others. What others write at the same time isn’t
        lost.

        Args:
            path: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
            rows: The rows, each with its values by the names of their columns: a text, a
                number, a yes or no, or null for nothing. Up to 10,000 at once.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        return await AsyncSessionsTables(self._connection).append(
            self._session_id, path=path, rows=rows, timeout=timeout
        )

    async def rows(
        self,
        *,
        path: str,
        where: Mapping[str, str | float | bool | None] | Omit = omit,
        limit: int | Omit = omit,
        timeout: float | None = None,
    ) -> FoundRows:
        """Find rows.

        Answers with the rows of a CSV or TSV file, or only with those that have the values you
        ask for, up to 10,000. For all of a longer table, read the file.

        Args:
            path: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
            where: Only rows that have all of these values, by the names of their columns.
            limit: How many rows to answer with at most. 10,000 by default, which is the most.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            BromateFileNotFoundError: There is no such file in this session.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        return await AsyncSessionsTables(self._connection).rows(
            self._session_id, path=path, where=where, limit=limit, timeout=timeout
        )

    async def upsert(
        self,
        *,
        path: str,
        key: list[str],
        rows: Sequence[Mapping[str, str | float | bool | None]],
        timeout: float | None = None,
    ) -> ChangedRows:
        """Change or add rows.

        Changes the rows that have the same values in the `key` columns, and adds those that
        aren’t there. Columns you leave out stay as they are. Doing it twice adds nothing
        twice.

        Args:
            path: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
            key: The columns by which a row is known. Every row needs a value for each of them.
            rows: The rows, each with its values by the names of their columns: a text, a
                number, a yes or no, or null for nothing. Up to 10,000 at once.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        return await AsyncSessionsTables(self._connection).upsert(
            self._session_id, path=path, key=key, rows=rows, timeout=timeout
        )


class AsyncSessionsDownloads:
    """The files a program gets from pages: an invoice, an export, a picture."""

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def list(
        self, session_id: str, /, *, timeout: float | None = None
    ) -> Page[AsyncDownload]:
        """List downloads.

        The files that pages of the session downloaded, newest first. A download is there once
        Bromate has its file, or it is clear that there won’t be one.

        Args:
            session_id: The session’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        data = await self._connection.request(
            "GET", path_of("/v1/sessions/{}/downloads", session_id), timeout=timeout
        )
        return Page([AsyncDownload(each) for each in data["data"]])

    async def get(
        self, session_id: str, id: str, /, *, timeout: float | None = None
    ) -> AsyncDownload:
        """Get a download.

        Whether there is a file, and where to get it.

        Args:
            session_id: The session’s id.
            id: The download’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            DownloadNotFoundError: There is no such download in this session, or it isn’t over
                yet.
        """
        data = await self._connection.request(
            "GET", path_of("/v1/sessions/{}/downloads/{}", session_id, id), timeout=timeout
        )
        return AsyncDownload(data)


class AsyncDownload(DownloadData):
    """A file that a page of a session downloaded."""


class AsyncSessionsFiles:
    """The files that an agent’s scripts work on in the session. A program puts some there
    before, and gets what came of it after.
    """

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def list(self, session_id: str, /, *, timeout: float | None = None) -> Page[SessionFile]:
        """List files.

        The files of the session, in all of its folders, up to 10,000. What pages downloaded is
        in the session’s downloads.

        Args:
            session_id: The session’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
        """
        data = await self._connection.request(
            "GET", path_of("/v1/sessions/{}/files", session_id), timeout=timeout
        )
        return Page([SessionFile(each) for each in data["data"]])

    async def read(self, session_id: str, path: str, /, *, timeout: float | None = None) -> bytes:
        """Read a file.

        Answers with what is in the file.

        Args:
            session_id: The session’s id.
            path: Where the file is, such as `/prices/shoes.csv`.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            BromateFileNotFoundError: There is no such file in this session.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        return await self._connection.request(
            "GET",
            path_of("/v1/sessions/{}/files/content", session_id) + query_of({"path": path}),
            answers_with_bytes=True,
            timeout=timeout,
        )

    async def write(
        self, session_id: str, path: str, data: FileContent, /, *, timeout: float | None = None
    ) -> None:
        """Write a file.

        Makes the file, with the folders it is in, or replaces what is in it. The file can have
        up to 1 GB: a large one is sent in parts.

        Args:
            session_id: The session’s id.
            path: Where the file is, such as `/prices/shoes.csv`.
            data: What is to be in it. A text is written as UTF-8. A file on the disk that is
                open as `"rb"` is read while it is sent, from its beginning.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        await self._connection.write(
            path_of("/v1/sessions/{}/files/content", session_id) + query_of({"path": path}),
            data,
            lambda size: self.create_upload(session_id, path=path, size=size, timeout=timeout),
            timeout=timeout,
        )

    async def create_upload(
        self, session_id: str, /, *, path: str, size: int, timeout: float | None = None
    ) -> Upload:
        """Make an upload.

        Answers with where to put a file of up to 1 GB, in parts. Send each part with `PUT`, in
        any order. The file is there once the last of them was answered. The addresses need no
        key, so you can give them to whoever has the file: a web page, or `curl -T`.

        Args:
            session_id: The session’s id.
            path: Where the file is, such as `/prices/shoes.csv`.
            size: How many bytes the file has, up to 1 GB.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        data = await self._connection.request(
            "POST",
            path_of("/v1/sessions/{}/files/uploads", session_id),
            body=given({"path": path, "size": size}),
            can_repeat=True,
            timeout=timeout,
        )
        return Upload(data)

    async def remove(self, session_id: str, path: str, /, *, timeout: float | None = None) -> None:
        """Delete a file.

        Deletes the file, or a folder with all that is in it.

        Args:
            session_id: The session’s id.
            path: Where the file is, such as `/prices/shoes.csv`.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            BromateFileNotFoundError: There is no such file in this session.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        await self._connection.request(
            "DELETE",
            path_of("/v1/sessions/{}/files/content", session_id) + query_of({"path": path}),
            timeout=timeout,
        )


class AsyncSessionsHandoffs:
    """What a program needs a person for: a login, a captcha, a decision."""

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def create(
        self, session_id: str, /, *, message: str, timeout: float | None = None
    ) -> AsyncHandoff:
        """Ask a person for help.

        Asks the members of the workspace to do something in the page the program used last.
        Stay connected, and wait for the answer. A session has one handoff at a time: another
        one ends the one before.

        Args:
            session_id: The session’s id.
            message: What is to be done, for the person who reads it, such as “Sign in to your
                bank”. It has up to 1,000 characters.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            NoPageError: No program is connected to the session, or it has no page open.
        """
        data = await self._connection.request(
            "POST",
            path_of("/v1/sessions/{}/handoffs", session_id),
            body=given({"message": message}),
            timeout=timeout,
        )
        return AsyncHandoff(self._connection, session_id, data)

    async def get(
        self, session_id: str, id: str, /, *, timeout: float | None = None
    ) -> AsyncHandoff:
        """Get a handoff.

        What came of it so far.

        Args:
            session_id: The session’s id.
            id: The handoff’s id.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            HandoffNotFoundError: Nothing was asked with this id in this session.
        """
        data = await self._connection.request(
            "GET", path_of("/v1/sessions/{}/handoffs/{}", session_id, id), timeout=timeout
        )
        return AsyncHandoff(self._connection, session_id, data)


class AsyncHandoff(HandoffData):
    """Something a program needs a person for, in the page it is in."""

    def __init__(self, connection: AsyncConnection, session_id: str, data: dict[str, Any]) -> None:
        super().__init__(data)
        self._connection = connection
        self._session_id = session_id

    async def wait(self) -> AsyncHandoff:
        """Waits while its `status` is `waiting`, and answers with it as it is then."""
        if self.status != "waiting":
            return self
        return await async_wait_while(
            lambda each: each.status == "waiting",
            lambda: AsyncSessionsHandoffs(self._connection).get(self._session_id, self.id),
        )


class AsyncSessionsTables:
    """The rows of CSV and TSV files, among the files of the session or in `/workspace`. The
    first row of a file has the names of its columns.
    """

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def append(
        self,
        session_id: str,
        /,
        *,
        path: str,
        rows: Sequence[Mapping[str, str | float | bool | None]],
        timeout: float | None = None,
    ) -> ChangedRows:
        """Add rows.

        Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A
        column that is new goes behind the others. What others write at the same time isn’t
        lost.

        Args:
            session_id: The session’s id.
            path: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
            rows: The rows, each with its values by the names of their columns: a text, a
                number, a yes or no, or null for nothing. Up to 10,000 at once.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        data = await self._connection.request(
            "POST",
            path_of("/v1/sessions/{}/tables/rows", session_id),
            body=given({"path": path, "rows": rows}),
            timeout=timeout,
        )
        return ChangedRows(data)

    async def rows(
        self,
        session_id: str,
        /,
        *,
        path: str,
        where: Mapping[str, str | float | bool | None] | Omit = omit,
        limit: int | Omit = omit,
        timeout: float | None = None,
    ) -> FoundRows:
        """Find rows.

        Answers with the rows of a CSV or TSV file, or only with those that have the values you
        ask for, up to 10,000. For all of a longer table, read the file.

        Args:
            session_id: The session’s id.
            path: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
            where: Only rows that have all of these values, by the names of their columns.
            limit: How many rows to answer with at most. 10,000 by default, which is the most.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            BromateFileNotFoundError: There is no such file in this session.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        data = await self._connection.request(
            "POST",
            path_of("/v1/sessions/{}/tables/query", session_id),
            body=given({"path": path, "where": where, "limit": limit}),
            can_repeat=True,
            timeout=timeout,
        )
        return FoundRows(data)

    async def upsert(
        self,
        session_id: str,
        /,
        *,
        path: str,
        key: list[str],
        rows: Sequence[Mapping[str, str | float | bool | None]],
        timeout: float | None = None,
    ) -> ChangedRows:
        """Change or add rows.

        Changes the rows that have the same values in the `key` columns, and adds those that
        aren’t there. Columns you leave out stay as they are. Doing it twice adds nothing
        twice.

        Args:
            session_id: The session’s id.
            path: Where the CSV or TSV file is, such as `/workspace/prices.csv`.
            key: The columns by which a row is known. Every row needs a value for each of them.
            rows: The rows, each with its values by the names of their columns: a text, a
                number, a yes or no, or null for nothing. Up to 10,000 at once.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SessionNotFoundError: The session is over, or another key opened it.
            FileRefusedError: This can’t be done with the file. `reason` says why.
        """
        data = await self._connection.request(
            "PUT",
            path_of("/v1/sessions/{}/tables/rows", session_id),
            body=given({"path": path, "key": key, "rows": rows}),
            timeout=timeout,
        )
        return ChangedRows(data)


class AsyncSites:
    """Functions that are built in for the sites you are signed in to, such as `gmail.list`."""

    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def list(self, *, timeout: float | None = None) -> Page[Site]:
        """List sites.

        The sites that functions are built in for, with what this key may do on each.

        Args:
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.
        """
        data = await self._connection.request("GET", "/v1/sites", timeout=timeout)
        return Page([Site(each) for each in data["data"]])

    async def get(self, site: str, /, *, timeout: float | None = None) -> AsyncSiteDescription:
        """Get a site.

        A site with its functions: what each does, and the JSON Schemas of what it takes and of
        what it answers with.

        Args:
            site: What the site is called here.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            SiteFunctionNotFoundError: There is no such site, or it has no such function.
                `message` has the names there are.
        """
        data = await self._connection.request("GET", path_of("/v1/sites/{}", site), timeout=timeout)
        return AsyncSiteDescription(data)

    async def call(
        self,
        site: str,
        name: str,
        /,
        *,
        args: list[Any] | Omit = omit,
        browser_id: str | Omit = omit,
        session_id: str | Omit = omit,
        confirmed: bool | Omit = omit,
        call_key: str | Omit = omit,
        timeout: float | None = None,
    ) -> SiteAnswer:
        """Call a function of a site.

        Does one thing on a site as the person who uses the browser, with their login there,
        and answers with what came of it. The browser asks the site as the site’s own pages do.
        It needs no session first.

        Args:
            site: What the site is called here.
            name: What the function of the site is called.
            args: What the function takes, in the order in which it takes it. Leave it out for
                nothing.
            browser_id: The browser whose logins it works with. It can be left out while only
                one that this key may use is online.
            session_id: The session to do it in, whose files the function finds. Without it,
                all calls of this key in a browser share a session, which ends ten minutes
                after the last one.
            confirmed: Whether a person said yes to this call. It takes that to send something
                with a key that has to ask first.
            call_key: A text of your own for this one call, such as a UUID, so that you can
                make it again when no answer came. For a day, a function that changes or sends
                something does so once for each key: while the first call goes on, the second
                waits for its answer, and after that it is refused with `AlreadyCalled`. After
                an error that says that nothing was done, the same key can be used again. What
                only reads takes no notice of it.
            timeout: How many seconds Bromate may take to answer, instead of what the client
                has.

        Raises:
            WrongArgumentsError: The function doesn’t take what is in `args`. `message` says
                why.
            NotAllowedError: You see the browser, and may not do this with it.
            SiteNotAllowedError: This key may not do that on the site.
            SiteFunctionNotFoundError: There is no such site, or it has no such function.
                `message` has the names there are.
            BrowserNotFoundError: There is no such browser, or you don’t see it.
            SessionNotFoundError: The session is over, or another key opened it.
            BrowserNeededError: No browser was given, and there isn’t exactly one online that
                this key may use.
            BrowserIsPrivateError: The browser is private, so only devices that were let in at
                the browser can work in it.
            BrowserOfflineError: The browser isn’t connected to Bromate now.
            SessionInUseError: A program is connected to the session over CDP.
            NotSignedInError: Nobody is signed in to the site in this browser.
            CallStoppedError: A person stopped it or works there now, it took too long, or the
                browser went away. Nothing was sent or changed.
            AlreadyCalledError: A call with the same `call_key` was made before, and did what
                it was to do. Nothing was done this time.
            MaybeSentError: It isn’t known whether the site did it. Don’t send this again
                before you looked, or it may be done twice.
            NeedsConfirmationError: It would send something, and this key has to ask a person
                first. Nothing was sent. After a yes, send the same again with `confirmed`.
            TooManySessionsError: This key has as many sessions open as it may.
            SiteFailedError: The site refused, or answered with something else than expected.
        """
        data = await self._connection.request(
            "POST",
            path_of("/v1/sites/{}/{}", site, name),
            body=given(
                {
                    "args": args,
                    "browserId": browser_id,
                    "sessionId": session_id,
                    "confirmed": confirmed,
                    "callKey": call_key,
                }
            ),
            takes_minutes=True,
            timeout=timeout,
        )
        return SiteAnswer(data)


class AsyncSiteDescription(SiteDescriptionData):
    """A site with its functions."""
