# Made from the public API of Bromate. What is changed here is lost the next time.

from datetime import datetime
from typing import Any, Final, Literal, TypedDict
from .._model import Model


class BrowserData(Model):
    """A browser that is connected to Bromate."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.id: Final[str] = data["id"]
        """The browser’s id."""
        self.owner_id: Final[str] = data["ownerId"]
        """The member whose browser it is."""
        self.name: Final[str] = data["name"]
        """What its owner calls it, such as “Work laptop”."""
        self.shared: Final[Literal["view", "control"] | None] = data["shared"]
        """What the other members of the workspace may do with it. `None` keeps it to its owner."""
        self.online: Final[bool] = data["online"]
        """Whether it is connected to Bromate now."""
        self.private: Final[bool] = data["private"]
        """Whether it is private: only devices that were let in at the browser see it and work in
        it. Its owner switches that in the extension.
        """
        self.created_at: Final[datetime] = datetime.fromisoformat(data["createdAt"])
        """When it was connected to Bromate first."""
        self.updated_at: Final[datetime] = datetime.fromisoformat(data["updatedAt"])
        """When something about it changed last, such as its name or whether it is online."""
        self.access: Final[Literal["view", "control", "manage"]] = data["access"]
        """What you may do with it: `"view"` is to look, `"control"` to work in it too, and
        `"manage"` to rename, share and remove it as well.
        """


class SessionData(Model):
    """A program’s time in a browser, with the tabs it opened. It is over when it is ended,
    and ten minutes after the program disconnected or an agent’s last script in it.
    """

    _secrets = ("cdp_url",)

    def __init__(self, data: dict[str, Any]) -> None:
        self.id: Final[str] = data["id"]
        """The session’s id."""
        self.browser_id: Final[str] = data["browserId"]
        """The browser it is in."""
        self.title: Final[str] = data["title"]
        """What it is for, which the members of the workspace see."""
        self.connected: Final[bool] = data["connected"]
        """Whether a program is connected to it now."""
        self.created_at: Final[datetime] = datetime.fromisoformat(data["createdAt"])
        """When it was started."""
        self.cdp_url: Final[str] = data["cdpUrl"]
        """What to connect to with `connect_over_cdp()` of Playwright, or `connect()` of
        Puppeteer. Whoever has it can use the browser until the session is over, so keep it to
        yourself.
        """
        self.viewer_url: Final[str] = data["viewerUrl"]
        """The page where members of the workspace watch the session, and take over."""


class DownloadData(Model):
    """A file that a page of a session downloaded."""

    _secrets = ("url",)

    def __init__(self, data: dict[str, Any]) -> None:
        self.id: Final[str] = data["id"]
        """The download’s id. Chrome calls it the guid, in its events about the download."""
        self.filename: Final[str] = data["filename"]
        """What the site calls the file."""
        self.size: Final[int | None] = data["size"]
        """How many bytes it has. `None` without a file."""
        self.url: Final[str | None] = data["url"]
        """Where to get the file, without a key, for an hour. Get the download again for a new
        one. `None` without a file, and 30 days after it was downloaded.
        """
        self.problem: Final[str | None] = data["problem"]
        """Why there is no file, for a person to read. `None` when there is one."""
        self.created_at: Final[datetime] = datetime.fromisoformat(data["createdAt"])
        """When it was downloaded."""


class HandoffData(Model):
    """Something a program needs a person for, in the page it is in."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.id: Final[str] = data["id"]
        """The handoff’s id."""
        self.status: Final[Literal["waiting", "done", "declined", "expired"]] = data["status"]
        """`"waiting"` until someone says that it is `"done"`, or `"declined"`. `"expired"` when
        nobody did within ten minutes, or the program disconnected.
        """
        self.reason: Final[str | None] = data["reason"]
        """What the person said about it."""


class SiteDescriptionData(Model):
    """A site with its functions."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.name: Final[str] = data["name"]
        """What the site is called here."""
        self.title: Final[str] = data["title"]
        """What people call it."""
        self.access: Final[Literal["none", "read", "change", "ask", "send"]] = data["access"]
        """What this key may do there. Each allows what comes before it as well: `"none"`,
        `"read"`, `"change"` what only the user sees, `"ask"` to send something to others once
        a person said yes, and `"send"`.
        """
        self.about: Final[str] = data["about"]
        """What is true of all of its functions, such as how things are called there."""
        self.functions: Final[list[SiteFunction]] = [
            SiteFunction(each) for each in data["functions"]
        ]
        """Its functions."""


class ChangedRows(Model):
    """What came of a change to a table."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.added: Final[int] = data["added"]
        """How many rows are new."""
        self.updated: Final[int] = data["updated"]
        """How many rows were there and are different now."""


class FoundRows(Model):
    """Rows of a table."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.rows: Final[list[dict[str, str]]] = data["rows"]
        """The rows in the order of the file, each with its values by the names of their columns.
        All are texts, as they are in the file.
        """
        self.more: Final[bool] = data["more"]
        """Whether the table has more rows like these."""


class ScrapedLink(Model):
    """A link of a page."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.url: Final[str] = data["url"]
        """Where it leads."""
        self.text: Final[str] = data["text"]
        """What it says. It is empty when it says nothing."""


class ScrapedPage(Model):
    """What a page had to say. Bromate doesn’t keep it."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.browser_id: Final[str] = data["browserId"]
        """The browser it was read in."""
        self.url: Final[str] = data["url"]
        """Where the page is, after the site sent the browser elsewhere."""
        self.status_code: Final[int | None] = data["statusCode"]
        """What the site answered with: `200`, or `404` with the page it has for that. `None` when
        it isn’t known, as for a page the browser had already.
        """
        self.title: Final[str] = data["title"]
        """The title of the page. It is empty when it has none."""
        self.description: Final[str | None] = data["description"]
        """What the page says it is about."""
        self.language: Final[str | None] = data["language"]
        """The language the page says it is in, such as `en` or `pt-BR`."""
        self.markdown: Final[str | None] = data.get("markdown")
        """What the page says, as Markdown. Only there when it was asked for."""
        self.html: Final[str | None] = data.get("html")
        """What the page says, as HTML without scripts, styles and classes. Only there when it was
        asked for.
        """
        self.raw_html: Final[str | None] = data.get("rawHtml")
        """The HTML of the page as it was when it was read, with everything in it. Only there when
        it was asked for.
        """
        self.links: Final[list[ScrapedLink] | None] = (
            [ScrapedLink(each) for each in data["links"]] if "links" in data else None
        )
        """Where the page leads to, each address once. Only there when it was asked for."""
        self.screenshot: Final[str | None] = data.get("screenshot")
        """A picture of the whole page, as a JPEG in base64. Only there when it was asked for."""


class SessionFile(Model):
    """A file of a session."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.path: Final[str] = data["path"]
        """Where it is, such as `/prices/shoes.csv`."""
        self.size: Final[int] = data["size"]
        """How many bytes it has."""
        self.changed_at: Final[datetime] = datetime.fromisoformat(data["changedAt"])
        """When it was last written."""


class Site(Model):
    """A site that functions are built in for."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.name: Final[str] = data["name"]
        """What the site is called here."""
        self.title: Final[str] = data["title"]
        """What people call it."""
        self.access: Final[Literal["none", "read", "change", "ask", "send"]] = data["access"]
        """What this key may do there. Each allows what comes before it as well: `"none"`,
        `"read"`, `"change"` what only the user sees, `"ask"` to send something to others once
        a person said yes, and `"send"`.
        """


class SiteAnswer(Model):
    """What came of a call."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.browser_id: Final[str] = data["browserId"]
        """The browser it was done in."""
        self.session_id: Final[str] = data["sessionId"]
        """The session it was done in. Files that the function saved are among its files."""
        self.result: Final[Any] = data["result"]
        """What the function answered. For one that opens a page it is an object with its `url`,
        and the page stays open in the session.
        """


class SiteFunction(Model):
    """A function of a site."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.name: Final[str] = data["name"]
        """What the function is called."""
        self.level: Final[Literal["read", "change", "send"]] = data["level"]
        """What it does at most: `"read"`, `"change"` what only the user sees, or `"send"`
        something to others.
        """
        self.about: Final[str] = data["about"]
        """What it does."""
        self.takes: Final[list[SiteParameter]] = [SiteParameter(each) for each in data["takes"]]
        """What goes into `args`, in this order."""
        self.answers: Final[dict[str, Any] | None] = data["answers"]
        """The JSON Schema of `result`. An answer may have more than it says, as functions learn
        to tell more. Null: the function answers with nothing.
        """


class SiteParameter(Model):
    """What a function takes at one place of `args`."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.name: Final[str] = data["name"]
        """What it is called."""
        self.required: Final[bool] = data["required"]
        """Whether it has to be given."""
        self.schema: Final[dict[str, Any]] = data["schema"]
        """Its JSON Schema."""


class Upload(Model):
    """Where to put a file, in parts."""

    _secrets = ("urls",)

    def __init__(self, data: dict[str, Any]) -> None:
        self.part_size: Final[int] = data["partSize"]
        """How many bytes of the file to put at each address. The last one gets the rest."""
        self.urls: Final[list[str]] = data["urls"]
        """One address for each part, in order. They work for an hour."""


class AlreadyCalled(TypedDict):
    """A call with the same `call_key` was made before, and did what it was to do. Nothing was
    done this time.
    """

    _tag: Literal["AlreadyCalled"]
    message: str
    """What is wrong, for a person to read."""


class BrowserIsPrivate(TypedDict):
    """The browser is private, so only devices that were let in at the browser can work in it."""

    _tag: Literal["BrowserIsPrivate"]
    id: str
    """The browser’s id."""
    message: str
    """What is wrong, for a person to read."""


class BrowserNeeded(TypedDict):
    """No browser was given, and there isn’t exactly one online that this key may use."""

    _tag: Literal["BrowserNeeded"]
    message: str
    """What is wrong, for a person to read."""


class BrowserNotFound(TypedDict):
    """There is no such browser, or you don’t see it."""

    _tag: Literal["BrowserNotFound"]
    id: str
    """The browser’s id."""
    message: str
    """What is wrong, for a person to read."""


class BrowserOffline(TypedDict):
    """The browser isn’t connected to Bromate now."""

    _tag: Literal["BrowserOffline"]
    id: str
    """The browser’s id."""
    message: str
    """What is wrong, for a person to read."""


class CallStopped(TypedDict):
    """A person stopped it or works there now, it took too long, or the browser went away.
    Nothing was sent or changed.
    """

    _tag: Literal["CallStopped"]
    message: str
    """What is wrong, for a person to read."""


class DownloadNotFound(TypedDict):
    """There is no such download in this session, or it isn’t over yet."""

    _tag: Literal["DownloadNotFound"]
    id: str
    """The download’s id."""
    message: str
    """What is wrong, for a person to read."""


class FileNotFound(TypedDict):
    """There is no such file in this session."""

    _tag: Literal["FileNotFound"]
    path: str
    """Where the file is, such as `/prices/shoes.csv`."""
    message: str
    """What is wrong, for a person to read."""


class FileRefused(TypedDict):
    """This can’t be done with the file. `reason` says why."""

    _tag: Literal["FileRefused"]
    path: str
    """Where the file is, such as `/prices/shoes.csv`."""
    reason: Literal[
        "is_folder",
        "not_in_folder",
        "bad_path",
        "too_large",
        "no_room",
        "read_only",
        "not_allowed",
        "no_table",
        "column_twice",
        "busy",
    ]
    """`"is_folder"`: there is a folder at this path. `"not_in_folder"`: a part of the path is
    a file. `"bad_path"`: no file can have this path. `"too_large"`: a file has 1 GB at
    most, and one that is written in one request 25 MB. A table has 10 MB at most, unless
    rows are only added. `"no_room"`: the session has 5 GB of files. `"read_only"`: what
    pages downloaded can’t be changed. `"not_allowed"`: this key may not use the files of
    the workspace, which are in `/workspace`. `"no_table"`: the name of a table ends with
    `.csv` or `.tsv`, and it is in UTF-8. `"column_twice"`: two columns of the table have
    the same name. `"busy"`: others keep changing the file. Nothing was written, so try
    again.
    """
    message: str
    """What is wrong, for a person to read."""


class HandoffNotFound(TypedDict):
    """Nothing was asked with this id in this session."""

    _tag: Literal["HandoffNotFound"]
    id: str
    """The handoff’s id."""
    message: str
    """What is wrong, for a person to read."""


class InvalidRequest(TypedDict):
    """Something in the request is missing or wrong. `message` says what."""

    _tag: Literal["InvalidRequest"]
    message: str
    """What is wrong, for a person to read."""


class MaybeSent(TypedDict):
    """It isn’t known whether the site did it. Don’t send this again before you looked, or it
    may be done twice.
    """

    _tag: Literal["MaybeSent"]
    message: str
    """What is wrong, for a person to read."""


class NeedsConfirmation(TypedDict):
    """It would send something, and this key has to ask a person first. Nothing was sent.
    After a yes, send the same again with `confirmed`.
    """

    _tag: Literal["NeedsConfirmation"]
    message: str
    """What is wrong, for a person to read."""


class NoPage(TypedDict):
    """No program is connected to the session, or it has no page open."""

    _tag: Literal["NoPage"]
    id: str
    """The session’s id."""
    message: str
    """What is wrong, for a person to read."""


class NotAllowed(TypedDict):
    """You see the browser, and may not do this with it."""

    _tag: Literal["NotAllowed"]
    needs: Literal["view", "control", "manage"]
    """The access it takes."""
    message: str
    """What is wrong, for a person to read."""


class NotSignedIn(TypedDict):
    """Nobody is signed in to the site in this browser."""

    _tag: Literal["NotSignedIn"]
    site: str
    """What the site is called here."""
    url: str
    """Where to sign in, in this browser."""
    message: str
    """What is wrong, for a person to read."""


class PageNotRead(TypedDict):
    """The browser couldn’t read the page. `reason` says why."""

    _tag: Literal["PageNotRead"]
    reason: Literal["unreachable", "timeout", "not_a_page", "too_large", "stopped"]
    """`"unreachable"`: the browser didn’t get to the site. `"timeout"`: the page, or what to
    wait for, didn’t come in time. `"not_a_page"`: it is a file, such as a PDF.
    `"too_large"`: there is more than fits into an answer. `"stopped"`: a person stopped
    it, or the browser went offline.
    """
    message: str
    """What is wrong, for a person to read."""


class PagesNotAllowed(TypedDict):
    """This key only calls functions of sites, and doesn’t work in pages."""

    _tag: Literal["PagesNotAllowed"]
    message: str
    """What is wrong, for a person to read."""


class SessionInUse(TypedDict):
    """A program is connected to the session over CDP."""

    _tag: Literal["SessionInUse"]
    message: str
    """What is wrong, for a person to read."""


class SessionNotFound(TypedDict):
    """The session is over, or another key opened it."""

    _tag: Literal["SessionNotFound"]
    id: str
    """The session’s id."""
    message: str
    """What is wrong, for a person to read."""


class SiteFailed(TypedDict):
    """The site refused, or answered with something else than expected."""

    _tag: Literal["SiteFailed"]
    message: str
    """What is wrong, for a person to read."""


class SiteFunctionNotFound(TypedDict):
    """There is no such site, or it has no such function. `message` has the names there are."""

    _tag: Literal["SiteFunctionNotFound"]
    message: str
    """What is wrong, for a person to read."""


class SiteNotAllowed(TypedDict):
    """This key may not do that on the site."""

    _tag: Literal["SiteNotAllowed"]
    site: str
    """What the site is called here."""
    needs: Literal["read", "change", "send"]
    """What the key would have to be allowed there: to `"read"`, to `"change"` what only the
    user sees, or to `"send"` something to others.
    """
    message: str
    """What is wrong, for a person to read."""


class TooManySessions(TypedDict):
    """This key has as many sessions open as it may."""

    _tag: Literal["TooManySessions"]
    limit: int
    """How many it may have open at a time."""
    message: str
    """What is wrong, for a person to read."""


class Unauthorized(TypedDict):
    """The key is missing or wrong, or it was removed."""

    _tag: Literal["Unauthorized"]
    message: str
    """What is wrong, for a person to read."""


class WrongArguments(TypedDict):
    """The function doesn’t take what is in `args`. `message` says why."""

    _tag: Literal["WrongArguments"]
    message: str
    """What is wrong, for a person to read."""
