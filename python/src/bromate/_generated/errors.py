# Made from the public API of Bromate. What is changed here is lost the next time.

from .._errors import ApiError
from .types import (
    AlreadyCalled,
    BrowserIsPrivate,
    BrowserNeeded,
    BrowserNotFound,
    BrowserOffline,
    CallStopped,
    DownloadNotFound,
    FileNotFound,
    FileRefused,
    HandoffNotFound,
    InvalidRequest,
    MaybeSent,
    NeedsConfirmation,
    NoPage,
    NotAllowed,
    NotSignedIn,
    PageNotRead,
    PagesNotAllowed,
    SessionInUse,
    SessionNotFound,
    SiteFailed,
    SiteFunctionNotFound,
    SiteNotAllowed,
    TooManySessions,
    Unauthorized,
    WrongArguments,
)


class AlreadyCalledError(ApiError):
    """A call with the same `call_key` was made before, and did what it was to do. Nothing was
    done this time.
    """

    body: AlreadyCalled


class BrowserIsPrivateError(ApiError):
    """The browser is private, so only devices that were let in at the browser can work in it."""

    body: BrowserIsPrivate


class BrowserNeededError(ApiError):
    """No browser was given, and there isn’t exactly one online that this key may use."""

    body: BrowserNeeded


class BrowserNotFoundError(ApiError):
    """There is no such browser, or you don’t see it."""

    body: BrowserNotFound


class BrowserOfflineError(ApiError):
    """The browser isn’t connected to Bromate now."""

    body: BrowserOffline


class CallStoppedError(ApiError):
    """A person stopped it or works there now, it took too long, or the browser went away.
    Nothing was sent or changed.
    """

    body: CallStopped


class DownloadNotFoundError(ApiError):
    """There is no such download in this session, or it isn’t over yet."""

    body: DownloadNotFound


class BromateFileNotFoundError(ApiError):
    """There is no such file in this session."""

    body: FileNotFound


class FileRefusedError(ApiError):
    """This can’t be done with the file. `reason` says why."""

    body: FileRefused


class HandoffNotFoundError(ApiError):
    """Nothing was asked with this id in this session."""

    body: HandoffNotFound


class InvalidRequestError(ApiError):
    """Something in the request is missing or wrong. `message` says what."""

    body: InvalidRequest


class MaybeSentError(ApiError):
    """It isn’t known whether the site did it. Don’t send this again before you looked, or it
    may be done twice.
    """

    body: MaybeSent


class NeedsConfirmationError(ApiError):
    """It would send something, and this key has to ask a person first. Nothing was sent.
    After a yes, send the same again with `confirmed`.
    """

    body: NeedsConfirmation


class NoPageError(ApiError):
    """No program is connected to the session, or it has no page open."""

    body: NoPage


class NotAllowedError(ApiError):
    """You see the browser, and may not do this with it."""

    body: NotAllowed


class NotSignedInError(ApiError):
    """Nobody is signed in to the site in this browser."""

    body: NotSignedIn


class PageNotReadError(ApiError):
    """The browser couldn’t read the page. `reason` says why."""

    body: PageNotRead


class PagesNotAllowedError(ApiError):
    """This key only calls functions of sites, and doesn’t work in pages."""

    body: PagesNotAllowed


class SessionInUseError(ApiError):
    """A program is connected to the session over CDP."""

    body: SessionInUse


class SessionNotFoundError(ApiError):
    """The session is over, or another key opened it."""

    body: SessionNotFound


class SiteFailedError(ApiError):
    """The site refused, or answered with something else than expected."""

    body: SiteFailed


class SiteFunctionNotFoundError(ApiError):
    """There is no such site, or it has no such function. `message` has the names there are."""

    body: SiteFunctionNotFound


class SiteNotAllowedError(ApiError):
    """This key may not do that on the site."""

    body: SiteNotAllowed


class TooManySessionsError(ApiError):
    """This key has as many sessions open as it may."""

    body: TooManySessions


class UnauthorizedError(ApiError):
    """The key is missing or wrong, or it was removed."""

    body: Unauthorized


class WrongArgumentsError(ApiError):
    """The function doesn’t take what is in `args`. `message` says why."""

    body: WrongArguments


ERROR_CLASSES: dict[str, type[ApiError]] = {
    "AlreadyCalled": AlreadyCalledError,
    "BrowserIsPrivate": BrowserIsPrivateError,
    "BrowserNeeded": BrowserNeededError,
    "BrowserNotFound": BrowserNotFoundError,
    "BrowserOffline": BrowserOfflineError,
    "CallStopped": CallStoppedError,
    "DownloadNotFound": DownloadNotFoundError,
    "FileNotFound": BromateFileNotFoundError,
    "FileRefused": FileRefusedError,
    "HandoffNotFound": HandoffNotFoundError,
    "InvalidRequest": InvalidRequestError,
    "MaybeSent": MaybeSentError,
    "NeedsConfirmation": NeedsConfirmationError,
    "NoPage": NoPageError,
    "NotAllowed": NotAllowedError,
    "NotSignedIn": NotSignedInError,
    "PageNotRead": PageNotReadError,
    "PagesNotAllowed": PagesNotAllowedError,
    "SessionInUse": SessionInUseError,
    "SessionNotFound": SessionNotFoundError,
    "SiteFailed": SiteFailedError,
    "SiteFunctionNotFound": SiteFunctionNotFoundError,
    "SiteNotAllowed": SiteNotAllowedError,
    "TooManySessions": TooManySessionsError,
    "Unauthorized": UnauthorizedError,
    "WrongArguments": WrongArgumentsError,
}
"""By what an answer says it is."""
