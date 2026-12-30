import json
from collections.abc import Iterable
from typing import Any

import httpx

Reply = httpx.Response | Exception

BROWSER = {
    "id": "browser-1",
    "ownerId": "user-1",
    "name": "Work laptop",
    "shared": None,
    "online": True,
    "private": False,
    "createdAt": "2026-12-24T09:00:00.000Z",
    "updatedAt": "2026-12-24T09:00:00.000Z",
    "access": "manage",
}
SESSION = {
    "id": "session-1",
    "browserId": "browser-1",
    "title": "Checking prices",
    "connected": False,
    "createdAt": "2026-12-24T09:00:00.000Z",
    "cdpUrl": "wss://api.test/v1/sessions/session-1/cdp?token=1",
    "viewerUrl": "https://test/browsers/browser-1",
}


def answer(body: object, status: int = 200, headers: dict[str, str] | None = None) -> Reply:
    return httpx.Response(status, json=body, headers=headers)


ODD_PATH = "/Preise & Größe #1?/50%+ 名.csv"
"""One that nobody would name so, with all that means something in an address."""
PNG = b"\x89PNG\r\n\x00\xff"
"""Isn't UTF-8."""


def nothing() -> Reply:
    return httpx.Response(204)


def session_not_found() -> Reply:
    return answer({"_tag": "SessionNotFound", "id": "session-1", "message": "It is over."}, 404)


def handoff(status: str, reason: str | None = None) -> Reply:
    return answer({"id": "handoff-1", "status": status, "reason": reason})


class Server:
    """Bromate as it answers: with each reply in turn. It is an error to ask for more."""

    def __init__(self, replies: Iterable[Reply]) -> None:
        self.left = list(replies)
        self.requests: list[httpx.Request] = []
        self.transport = httpx.MockTransport(self._reply)

    def _reply(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        reply = self.left.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    @property
    def calls(self) -> list[str]:
        return [f"{each.method} {each.url.raw_path.decode()}" for each in self.requests]

    def body(self, index: int) -> Any:
        return json.loads(self.requests[index].content)
