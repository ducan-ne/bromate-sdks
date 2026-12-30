import io
import os
import random
import re
import time
from collections.abc import AsyncIterator, Awaitable, Callable, Iterator, Mapping
from itertools import count
from typing import IO, Any, Final, Literal, Self, TypeVar
from urllib.parse import quote, urlencode

import anyio
import httpx
from anyio import to_thread

from ._errors import (
    ApiError,
    BromateConnectionError,
    BromateError,
    BromateTimeoutError,
    text_in,
)
from ._generated.constants import BASE_URL, LARGEST_REQUEST
from ._generated.errors import ERROR_CLASSES
from ._generated.types import Upload

Value = TypeVar("Value")
Method = Literal["DELETE", "GET", "PATCH", "POST", "PUT"]

FileContent = bytes | str | IO[bytes]
"""What a file is to have in it. One on the disk that is open as `"rb"` is read while it is sent."""

MINUTE = 60.0
LONGEST_DELAY = 8.0
LONGEST_WAIT = MINUTE
"""A server that asks for more than this gets its error raised instead."""
POLL_EVERY = 2.0
CHUNK = 256 * 1024
"""How much of a file is read at a time. A larger piece takes httpx long, as it copies what is
left of one each time that some of it was sent.
"""


class Omit:
    """What isn't given, where `None` says something: that nobody else has the browser, say."""

    def __bool__(self) -> Literal[False]:
        return False

    def __repr__(self) -> str:
        return "omit"


omit: Final = Omit()


def given(body: dict[str, object]) -> dict[str, object]:
    return {name: value for name, value in body.items() if not isinstance(value, Omit)}


def path_of(template: str, *ids: str) -> str:
    """A path with ids in it. One that is empty, or goes up, would lead somewhere else."""
    for each in ids:
        if re.fullmatch(r"\.{0,2}", str(each or "")):
            raise BromateError(f"{each!r} is no id.")
    return template.format(*(quote(each, safe="") for each in ids))


def query_of(values: dict[str, str]) -> str:
    """What follows a path. Whatever is in the values arrives as it is."""
    return f"?{urlencode(values)}"


class _Part:
    """Some of a file. It is read while it is sent, and again when it is sent again."""

    def __init__(self, file: IO[bytes], start: int, size: int) -> None:
        self._file = file
        self._start = start
        self.size = size

    def __iter__(self) -> Iterator[bytes]:
        self._file.seek(self._start)
        left = self.size
        while chunk := self._file.read(min(CHUNK, left)):
            left -= len(chunk)
            yield chunk

    async def in_threads(self) -> AsyncIterator[bytes]:
        """The same, while others go on with what they do."""
        chunks = iter(self)
        while chunk := await to_thread.run_sync(next, chunks, b""):
            yield chunk


def _file_with(data: FileContent) -> IO[bytes]:
    if isinstance(data, str):
        data = data.encode()
    return io.BytesIO(data) if isinstance(data, bytes) else data


def _parts_of(file: IO[bytes], size: int, upload: Upload) -> Iterator[tuple[str, _Part]]:
    """Where each part goes, and what is in it."""
    for index, url in enumerate(upload.urls):
        start = index * upload.part_size
        yield url, _Part(file, start, min(upload.part_size, size - start))


class _Settings:
    """What requests have in common, and what to make of an answer. It sends nothing itself."""

    def __init__(
        self,
        api_key: str | None,
        base_url: str | None,
        timeout: float | None,
        max_retries: int,
        headers: Mapping[str, str] | None,
    ) -> None:
        key = api_key or os.environ.get("BROMATE_API_KEY")
        if not key:
            raise BromateError(
                "There is no API key. Make one under “Who has access” in Bromate, "
                "and give it as `api_key` or in BROMATE_API_KEY."
            )
        self.base_url = (base_url or os.environ.get("BROMATE_BASE_URL") or BASE_URL).rstrip("/")
        self.timeout = timeout
        self.max_retries = max_retries
        self.headers = httpx.Headers(
            {
                "accept": "application/json, application/octet-stream",
                "authorization": f"Bearer {key}",
            }
        )
        self.headers.update(headers)

    def options(
        self,
        body: dict[str, object] | None,
        data: _Part | None,
        *,
        timeout: float | None,
        takes_minutes: bool,
        is_signed: bool,
    ) -> dict[str, Any]:
        headers = self.headers.copy()
        if is_signed:
            headers.pop("authorization", None)
        if data is not None:
            headers["content-length"] = str(data.size)
            headers.setdefault("content-type", "application/octet-stream")
        by_default = 10 * MINUTE if takes_minutes else MINUTE
        given = [each for each in (timeout, self.timeout, by_default) if each is not None]
        options = {"headers": headers, "timeout": given[0]}
        return options if body is None else {**options, "json": body}

    def read(self, response: httpx.Response, as_bytes: bool) -> Any:
        if as_bytes and response.is_success:
            return response.content
        try:
            body = response.json() if response.content else None
            is_json = True
        except ValueError:
            body, is_json = response.text, False
        if not response.is_success:
            raise _error_of(response, body)
        if not is_json:
            raise BromateError(
                f"{self.base_url} answered with something else than JSON. Is it Bromate's API?"
            )
        return body

    def failure(self, error: httpx.RequestError) -> BromateError:
        if isinstance(error, httpx.TimeoutException):
            return BromateTimeoutError("Bromate didn't answer in time.")
        return BromateConnectionError(f"Bromate can't be reached at {self.base_url}.")

    def delay_after(self, can_repeat: bool, error: BromateError, retries: int) -> float | None:
        """How long to wait before the next try, if there is to be one."""
        if retries >= self.max_retries or not _may_help(can_repeat, error):
            return None
        asked = error.headers.get("retry-after", "") if isinstance(error, ApiError) else ""
        if re.fullmatch(r"\d+(\.\d+)?", asked):
            return float(asked) if float(asked) <= LONGEST_WAIT else None
        # Longer each time, and not the same for all who wait.
        return min(LONGEST_DELAY, 0.5 * 2**retries) * random.uniform(0.75, 1)


def _error_of(response: httpx.Response, body: object) -> ApiError:
    error_class = ERROR_CLASSES.get(text_in(body, "_tag") or "", ApiError)
    return error_class(response.status_code, body, response.headers)


def _may_help(can_repeat: bool, error: BromateError) -> bool:
    """One that makes something may have made it, unless Bromate says it didn't even look."""
    if isinstance(error, ApiError) and error.status == 429:
        return True
    is_passing = isinstance(error, BromateConnectionError) or (
        isinstance(error, ApiError) and error.status >= 500
    )
    return is_passing and can_repeat


def _is_done(method: Method, error: BromateError, retries: int) -> bool:
    """Whether the try before did it, and its answer was lost."""
    return (
        retries > 0 and method == "DELETE" and isinstance(error, ApiError) and error.status == 404
    )


class Connection:
    """Sends requests, and sends them again."""

    def __init__(self, settings: _Settings, http: httpx.Client) -> None:
        self._settings = settings
        self.http = http

    def write(
        self,
        path: str,
        data: FileContent,
        create_upload: Callable[[int], Upload],
        *,
        timeout: float | None,
    ) -> None:
        """Sends a file in one request, or in parts if it is too large for that. `create_upload`
        says where those go.
        """
        file = _file_with(data)
        size = file.seek(0, io.SEEK_END)
        if size <= LARGEST_REQUEST:
            self.request("PUT", path, data=_Part(file, 0, size), timeout=timeout)
            return
        for url, part in _parts_of(file, size, create_upload(size)):
            self.request("PUT", url, data=part, is_signed=True, timeout=timeout)

    def request(
        self,
        method: Method,
        path: str,
        *,
        body: dict[str, object] | None = None,
        data: _Part | None = None,
        answers_with_bytes: bool = False,
        takes_minutes: bool = False,
        can_repeat: bool = False,
        is_signed: bool = False,
        timeout: float | None,
    ) -> Any:
        """Sends a request. A path that `is_signed` is a whole address, and needs no key."""
        settings = self._settings
        options = settings.options(
            body, data, timeout=timeout, takes_minutes=takes_minutes, is_signed=is_signed
        )
        url = path if is_signed else settings.base_url + path
        for retries in count():
            try:
                try:
                    content = data
                    response = self.http.request(method, url, content=content, **options)
                except httpx.RequestError as error:
                    raise settings.failure(error) from error
                return settings.read(response, answers_with_bytes)
            except BromateError as error:
                if _is_done(method, error, retries):
                    return None
                can_help = can_repeat or method != "POST"
                delay = settings.delay_after(can_help, error, retries)
                if delay is None:
                    raise
            time.sleep(delay)


class AsyncConnection:
    """Sends requests, and sends them again."""

    def __init__(self, settings: _Settings, http: httpx.AsyncClient) -> None:
        self._settings = settings
        self.http = http

    async def write(
        self,
        path: str,
        data: FileContent,
        create_upload: Callable[[int], Awaitable[Upload]],
        *,
        timeout: float | None,
    ) -> None:
        """Sends a file in one request, or in parts if it is too large for that. `create_upload`
        says where those go.
        """
        file = _file_with(data)
        size = file.seek(0, io.SEEK_END)
        if size <= LARGEST_REQUEST:
            await self.request("PUT", path, data=_Part(file, 0, size), timeout=timeout)
            return
        for url, part in _parts_of(file, size, await create_upload(size)):
            await self.request("PUT", url, data=part, is_signed=True, timeout=timeout)

    async def request(
        self,
        method: Method,
        path: str,
        *,
        body: dict[str, object] | None = None,
        data: _Part | None = None,
        answers_with_bytes: bool = False,
        takes_minutes: bool = False,
        can_repeat: bool = False,
        is_signed: bool = False,
        timeout: float | None,
    ) -> Any:
        """Sends a request. A path that `is_signed` is a whole address, and needs no key."""
        settings = self._settings
        options = settings.options(
            body, data, timeout=timeout, takes_minutes=takes_minutes, is_signed=is_signed
        )
        url = path if is_signed else settings.base_url + path
        for retries in count():
            try:
                try:
                    content = data and data.in_threads()
                    response = await self.http.request(method, url, content=content, **options)
                except httpx.RequestError as error:
                    raise settings.failure(error) from error
                return settings.read(response, answers_with_bytes)
            except BromateError as error:
                if _is_done(method, error, retries):
                    return None
                can_help = can_repeat or method != "POST"
                delay = settings.delay_after(can_help, error, retries)
                if delay is None:
                    raise
            await anyio.sleep(delay)


class Client:
    def __init__(
        self,
        api_key: str | None = None,
        *,
        base_url: str | None = None,
        timeout: float | None = None,
        max_retries: int = 2,
        headers: Mapping[str, str] | None = None,
        http_client: httpx.Client | None = None,
    ) -> None:
        """
        Args:
            api_key: A key from “Who has access” in Bromate. `BROMATE_API_KEY` in the environment
                by default.
            base_url: Where the API is. `BROMATE_BASE_URL` in the environment by default, and else
                https://api.bromate.co.
            timeout: How many seconds Bromate may take to answer. A minute by default, and ten for
                functions of sites.
            max_retries: How often a request that failed is sent again when that may help.
            headers: Sent with every request.
            http_client: What sends the requests, for a proxy or certificates of your own.
        """
        settings = _Settings(api_key, base_url, timeout, max_retries, headers)
        self._connection = Connection(settings, http_client or httpx.Client())

    def close(self) -> None:
        """Closes its connections to Bromate."""
        self._connection.http.close()

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()


class AsyncClient:
    def __init__(
        self,
        api_key: str | None = None,
        *,
        base_url: str | None = None,
        timeout: float | None = None,
        max_retries: int = 2,
        headers: Mapping[str, str] | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        """
        Args:
            api_key: A key from “Who has access” in Bromate. `BROMATE_API_KEY` in the environment
                by default.
            base_url: Where the API is. `BROMATE_BASE_URL` in the environment by default, and else
                https://api.bromate.co.
            timeout: How many seconds Bromate may take to answer. A minute by default, and ten for
                functions of sites.
            max_retries: How often a request that failed is sent again when that may help.
            headers: Sent with every request.
            http_client: What sends the requests, for a proxy or certificates of your own.
        """
        settings = _Settings(api_key, base_url, timeout, max_retries, headers)
        self._connection = AsyncConnection(settings, http_client or httpx.AsyncClient())

    async def close(self) -> None:
        """Closes its connections to Bromate."""
        await self._connection.http.aclose()

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(self, *_: object) -> None:
        await self.close()


def wait_while(is_waiting: Callable[[Value], bool], ask: Callable[[], Value]) -> Value:
    """Asks again until it is something else."""
    while is_waiting(value := ask()):
        time.sleep(POLL_EVERY)
    return value


async def async_wait_while(
    is_waiting: Callable[[Value], bool], ask: Callable[[], Awaitable[Value]]
) -> Value:
    """Asks again until it is something else."""
    while is_waiting(value := await ask()):
        await anyio.sleep(POLL_EVERY)
    return value
