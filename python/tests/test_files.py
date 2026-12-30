from pathlib import Path
from typing import Any

import httpx
import pytest
from server import SESSION, Reply, Server, answer, nothing

from bromate import ApiError, AsyncBromate, Bromate, FileRefusedError

MOST = 25_000_000
"""What one request takes."""
FILM = bytes(range(251)) * (MOST // 251 + 1)
"""More than that. No two parts of it are the same."""
CONTENT = "PUT /v1/sessions/session-1/files/content?path=%2Ffilm.mp4"
UPLOADS = "POST /v1/sessions/session-1/files/uploads"


def connect(*replies: Reply, **options: Any) -> tuple[Bromate, Server]:
    server = Server(replies)
    http = httpx.Client(transport=server.transport)
    given: dict[str, Any] = {"api_key": "bromate_test", "base_url": "https://api.test", **options}
    return Bromate(http_client=http, **given), server


def busy() -> Reply:
    return answer({}, 503, {"retry-after": "0"})


def upload_in(parts: int, part_size: int) -> Reply:
    urls = [f"https://files.test/film/{part}?token=signed" for part in range(1, parts + 1)]
    return answer({"partSize": part_size, "urls": urls})


def test_what_is_too_large_for_a_request_goes_in_parts_which_need_no_key() -> None:
    bromate, server = connect(
        busy(),
        upload_in(3, 10_000_000),
        nothing(),
        busy(),
        nothing(),
        nothing(),
        headers={"x-program": "films"},
    )
    bromate.sessions.files.write("session-1", "/film.mp4", FILM)
    parts = [f"PUT /film/{part}?token=signed" for part in (1, 2, 2, 3)]
    # Making the upload twice does no harm.
    assert server.calls == [UPLOADS, UPLOADS, *parts]
    assert server.body(1) == {"path": "/film.mp4", "size": len(FILM)}
    first, failed, second, third = server.requests[2:]
    for part in (first, failed, second, third):
        assert part.url.host == "files.test"
        assert "authorization" not in part.headers
        assert part.headers["x-program"] == "films"
        assert part.headers["content-length"] == str(len(part.content))
        assert "transfer-encoding" not in part.headers
    assert failed.content == second.content
    assert len(first.content) == len(second.content) == 10_000_000
    assert first.content + second.content + third.content == FILM


def test_a_file_from_the_disk_goes_as_a_whole(tmp_path: Path) -> None:
    path = tmp_path / "film.mp4"
    path.write_bytes(FILM)
    bromate, server = connect(upload_in(2, 20_000_000), nothing(), busy(), nothing(), nothing())
    with path.open("rb") as film:
        # Whoever looked at how it begins doesn't lose that.
        film.read(12)
        bromate.sessions.files.write("session-1", "/film.mp4", film)
    first, failed, second = server.requests[1:]
    assert failed.content == second.content
    assert first.content + second.content == FILM
    path.write_bytes(b"short")
    with path.open("rb") as film:
        bromate.sessions.files.write("session-1", "/film.mp4", film)
    assert server.calls[-1] == CONTENT
    assert server.requests[-1].content == b"short"


def test_what_one_request_takes_goes_in_one() -> None:
    bromate, server = connect(nothing())
    bromate.sessions.files.write("session-1", "/film.mp4", FILM[:MOST])
    assert server.calls == [CONTENT]
    assert len(server.requests[0].content) == MOST
    assert server.requests[0].headers["authorization"] == "Bearer bromate_test"


def test_a_part_or_an_upload_that_is_refused_says_why() -> None:
    gone = httpx.Response(403, text="This link is not valid any more.")
    bromate, server = connect(upload_in(3, 10_000_000), nothing(), gone)
    with pytest.raises(ApiError, match=r"^This link is not valid any more\.$") as late:
        bromate.sessions.files.write("session-1", "/film.mp4", FILM)
    assert late.value.status == 403
    assert server.left == []

    refused = {"_tag": "FileRefused", "path": "/film.mp4", "reason": "no_room", "message": "Full."}
    bromate, server = connect(answer(refused, 422))
    with pytest.raises(FileRefusedError, match="Full"):
        bromate.sessions.files.write("session-1", "/film.mp4", FILM)
    assert server.calls == [UPLOADS]


def test_an_upload_can_be_given_to_somebody_else_and_is_not_in_logs() -> None:
    bromate, _ = connect(upload_in(1, 100_000_000))
    upload = bromate.sessions.files.create_upload("session-1", path="/film.mp4", size=3)
    assert upload.urls == ["https://files.test/film/1?token=signed"]
    assert "signed" not in repr(upload)


def test_functions_of_sites_have_ten_minutes_unless_one_says_another_time() -> None:
    called = {"browserId": "browser-1", "sessionId": "session-1", "result": "a@example.com"}

    def seconds(**options: Any) -> list[float]:
        bromate, server = connect(answer({"data": []}), answer(called), answer(called), **options)
        bromate.browsers.list()
        bromate.sites.call("gmail", "accounts")
        bromate.sites.call("gmail", "accounts", timeout=7)
        return [request.extensions["timeout"]["read"] for request in server.requests]

    assert seconds() == [60, 600, 7]
    assert seconds(timeout=5) == [5, 5, 7]


@pytest.mark.anyio
async def test_does_the_same_with_async(tmp_path: Path) -> None:
    path = tmp_path / "film.mp4"
    path.write_bytes(FILM)
    server = Server(
        [answer(SESSION), upload_in(2, 20_000_000), nothing(), busy(), nothing(), nothing()]
    )
    http = httpx.AsyncClient(transport=server.transport)
    async with AsyncBromate(
        "bromate_test", base_url="https://api.test", http_client=http
    ) as bromate:
        files = (await bromate.sessions.get("session-1")).files
        with path.open("rb") as film:
            await files.write("/film.mp4", film)
        await files.write("/film.mp4", FILM[:MOST])
    assert server.calls[1] == UPLOADS
    first, failed, second = server.requests[2:5]
    assert not any("authorization" in part.headers for part in (first, failed, second))
    assert failed.content == second.content
    assert first.content + second.content == FILM
    assert server.calls[5] == CONTENT
