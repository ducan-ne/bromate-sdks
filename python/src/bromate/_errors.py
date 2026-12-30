from typing import Any, cast

import httpx


class BromateError(Exception):
    """What the SDK raises, whatever went wrong."""


class BromateConnectionError(BromateError):
    """Bromate can't be reached, or the connection was lost before it answered."""


class BromateTimeoutError(BromateConnectionError):
    """Bromate didn't answer in time."""


class ApiError(BromateError):
    """Bromate answered with an error. Those it documents have classes of their own."""

    status: int
    """The status of the answer, such as 404."""
    body: Any
    """What the answer said: the error as a dictionary, or text when it isn't JSON."""
    headers: httpx.Headers

    def __init__(self, status: int, body: object, headers: httpx.Headers) -> None:
        super().__init__(_message_in(body, headers) or f"Bromate answered with status {status}.")
        self.status = status
        self.body = body
        self.headers = headers


def _message_in(body: object, headers: httpx.Headers) -> str | None:
    # Where the parts of a file are put, the API answers with a text. A page of something in
    # between is none for people.
    if isinstance(body, str) and headers.get("content-type", "").startswith("text/plain"):
        return body
    return text_in(body, "message")


def text_in(body: object, name: str) -> str | None:
    """A field of an answer that may be anything."""
    value = cast(dict[str, object], body).get(name) if isinstance(body, dict) else None
    return value if isinstance(value, str) else None
