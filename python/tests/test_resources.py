import json
from datetime import UTC, datetime

import httpx
import pytest
from server import (
    BROWSER,
    ODD_PATH,
    PNG,
    SESSION,
    Reply,
    Server,
    answer,
    handoff,
    nothing,
    session_not_found,
)

from bromate import (
    ApiError,
    AsyncBromate,
    Bromate,
    BromateConnectionError,
    BromateError,
    BromateFileNotFoundError,
    BromateTimeoutError,
    FileRefusedError,
    MaybeSentError,
    PageNotReadError,
    SiteFailedError,
)


def connect(*replies: Reply) -> tuple[Bromate, Server]:
    server = Server(replies)
    http = httpx.Client(transport=server.transport)
    return Bromate("bromate_test", base_url="https://api.test", http_client=http), server


def connect_async(*replies: Reply) -> tuple[AsyncBromate, Server]:
    server = Server(replies)
    http = httpx.AsyncClient(transport=server.transport)
    return AsyncBromate("bromate_test", base_url="https://api.test", http_client=http), server


def test_objects_do_what_can_be_done_with_them() -> None:
    bromate, server = connect(
        answer({"data": [BROWSER]}),
        answer({**BROWSER, "name": "Laptop"}),
        answer(BROWSER),
        nothing(),
    )
    [browser] = bromate.browsers.list()
    assert browser.created_at == datetime(2026, 12, 24, 9, tzinfo=UTC)
    assert repr(browser).startswith("Browser(id='browser-1', owner_id='user-1', ")
    renamed = browser.update(name="Laptop")
    assert renamed.name == "Laptop"
    # Nobody else has it any more, which isn't the same as saying nothing about it.
    renamed.update(shared=None).remove()
    assert server.calls == [
        "GET /v1/browsers",
        "PATCH /v1/browsers/browser-1",
        "PATCH /v1/browsers/browser-1",
        "DELETE /v1/browsers/browser-1",
    ]
    assert [server.body(1), server.body(2)] == [{"name": "Laptop"}, {"shared": None}]


def test_a_session_ends_with_its_block() -> None:
    bromate, server = connect(answer(SESSION), nothing(), answer(SESSION), session_not_found())
    with bromate.sessions.create(browser_id="browser-1", title="Checking prices") as session:
        assert session.cdp_url == SESSION["cdpUrl"]
        # Its token would be in every log.
        assert "cdp_url=..., viewer_url='https://test/" in repr(session)
    # It was over already, which hides nothing.
    with (
        pytest.raises(RuntimeError, match="closed"),
        bromate.sessions.create(browser_id="browser-1"),
    ):
        raise RuntimeError("The shop is closed")
    assert [each.method for each in server.requests] == ["POST", "DELETE", "POST", "DELETE"]
    assert server.body(0) == {"browserId": "browser-1", "title": "Checking prices"}


def test_waits_for_a_handoff(waited: list[float]) -> None:
    bromate, server = connect(
        answer(SESSION), handoff("waiting"), handoff("waiting"), handoff("done", "Signed in")
    )
    asked = bromate.sessions.get("session-1").handoffs.create(message="Sign in")
    done = asked.wait()
    assert (done.status, done.reason) == ("done", "Signed in")
    assert waited == [2]
    assert server.calls[-1] == "GET /v1/sessions/session-1/handoffs/handoff-1"
    # It has nothing left to wait for.
    assert done.wait() is done


PAGE = {
    "browserId": "browser-1",
    "url": "https://example.com/",
    "statusCode": 404,
    "title": "Not here",
    "description": None,
    "language": "en",
    "links": [{"url": "https://example.com/home", "text": "Home"}],
}


def test_the_client_itself_reads_a_page() -> None:
    not_read = {"_tag": "PageNotRead", "reason": "not_a_page", "message": "It is a file."}
    bromate, server = connect(answer(PAGE), answer(not_read, 422))
    # The first is the API's, in milliseconds, and the second is how long the request may take.
    page = bromate.scrape(
        url="https://example.com",
        formats=["links"],
        only_main_content=False,
        timeout=5_000,
        request_timeout=9.0,
    )
    assert (page.status_code, page.description, page.markdown) == (404, None, None)
    assert [(link.url, link.text) for link in page.links or []] == [
        ("https://example.com/home", "Home")
    ]
    assert server.calls == ["POST /v1/scrape"]
    assert server.body(0) == {
        "url": "https://example.com",
        "formats": ["links"],
        "onlyMainContent": False,
        "timeout": 5_000,
    }
    assert server.requests[0].extensions["timeout"]["read"] == 9
    with pytest.raises(PageNotReadError, match="It is a file") as caught:
        bromate.scrape(url="https://example.com/a.pdf")
    assert (caught.value.status, caught.value.body["reason"]) == (422, "not_a_page")


def called(result: object) -> Reply:
    return answer({"browserId": "browser-1", "sessionId": "session-1", "result": result})


def test_calls_functions_of_sites() -> None:
    bromate, server = connect(called({"threads": [], "next": None}), called(None))
    listed = bromate.sites.call("gmail", "list", args=[{"limit": 10}])
    assert (listed.session_id, listed.result["threads"]) == ("session-1", [])
    sent = bromate.sites.call(
        "gmail", "send", args=[{"to": "ada@example.com"}], browser_id="browser-1", confirmed=True
    )
    assert sent.result is None
    assert server.calls == ["POST /v1/sites/gmail/list", "POST /v1/sites/gmail/send"]
    assert server.body(0) == {"args": [{"limit": 10}]}
    assert server.body(1) == {
        "args": [{"to": "ada@example.com"}],
        "browserId": "browser-1",
        "confirmed": True,
    }


def test_sends_nothing_twice(waited: list[float]) -> None:
    maybe_sent = {"_tag": "MaybeSent", "message": "Nobody knows whether it was sent."}
    failures: list[tuple[Reply, type[BromateError]]] = [
        (answer(maybe_sent, 422), MaybeSentError),
        (answer({"_tag": "SiteFailed", "message": "It broke."}, 502), SiteFailedError),
        (answer({}, 503), ApiError),
        (httpx.ReadError("The connection was lost"), BromateConnectionError),
        (httpx.ReadTimeout("Too late"), BromateTimeoutError),
    ]
    for failure, error in failures:
        bromate, server = connect(failure)
        with pytest.raises(error):
            bromate.sites.call("gmail", "send", args=[{"to": "ada@example.com"}])
        assert len(server.requests) == 1
    assert waited == []
    # There was no room for it, so nothing was begun.
    busy, server = connect(answer({}, 429, {"retry-after": "3"}), called([]))
    assert busy.sites.call("gmail", "accounts").result == []
    assert waited == [3]


LISTED = {"path": ODD_PATH, "size": 8, "changedAt": "2026-12-24T09:00:00.000Z"}
NOT_FOUND = {"_tag": "FileNotFound", "path": "/no.csv", "message": "There is no /no.csv."}
REFUSED = {
    "_tag": "FileRefused",
    "path": "/downloads/a",
    "reason": "read_only",
    "message": "It stays.",
}


def test_files_go_to_a_session_and_come_back_as_they_are() -> None:
    bromate, server = connect(
        answer(SESSION),
        answer({}, 503),
        nothing(),
        nothing(),
        nothing(),
        httpx.Response(200, content=PNG),
        httpx.Response(200, content=b""),
        answer({"data": [LISTED]}),
        nothing(),
    )
    files = bromate.sessions.get("session-1").files
    files.write(ODD_PATH, PNG)
    files.write("/größe.txt", "größe")
    files.write(".", b"")
    assert files.read(ODD_PATH) == PNG
    assert files.read("/empty") == b""
    [listed] = files.list()
    assert (listed.path, listed.size) == (ODD_PATH, 8)
    files.remove(ODD_PATH)
    asked = server.requests[1:]
    content = "/v1/sessions/session-1/files/content"
    assert [(each.method, each.url.path, each.url.params.get("path")) for each in asked] == [
        ("PUT", content, ODD_PATH),
        ("PUT", content, ODD_PATH),
        ("PUT", content, "/größe.txt"),
        ("PUT", content, "."),
        ("GET", content, ODD_PATH),
        ("GET", content, "/empty"),
        ("GET", "/v1/sessions/session-1/files", None),
        ("DELETE", content, ODD_PATH),
    ]
    assert [each.content for each in asked[:4]] == [PNG, PNG, "größe".encode(), b""]
    assert {each.headers["content-type"] for each in asked[:4]} == {"application/octet-stream"}


def test_a_file_that_cannot_be_read_or_written_is_an_error_of_its_own() -> None:
    bromate, _ = connect(answer(NOT_FOUND, 404), answer(REFUSED, 422))
    with pytest.raises(BromateFileNotFoundError, match=r"There is no /no\.csv") as missing:
        bromate.sessions.files.read("session-1", "/no.csv")
    assert (missing.value.status, missing.value.body["path"]) == (404, "/no.csv")
    with pytest.raises(FileRefusedError) as refused:
        bromate.sessions.files.write("session-1", "/downloads/a", PNG)
    assert refused.value.body["reason"] == "read_only"


def test_rows_go_to_a_table_and_come_back_as_texts() -> None:
    bromate, server = connect(
        answer(SESSION),
        answer({"added": 1, "updated": 0}),
        answer({"added": 0, "updated": 1}),
        answer({"rows": [{"shop": "Clogs", "price": "12"}], "more": True}),
    )
    tables = bromate.sessions.get("session-1").tables
    path = "/workspace/prices.csv"
    texts = [{"shop": "Clogs"}]
    assert tables.append(path=path, rows=texts).added == 1
    changed = tables.upsert(
        path=path, key=["shop"], rows=[{"shop": "Clogs", "price": 12, "note": None}]
    )
    assert (changed.added, changed.updated) == (0, 1)
    found = tables.rows(path=path, where={"price": 12})
    assert (found.rows, found.more) == ([{"shop": "Clogs", "price": "12"}], True)
    url = "/v1/sessions/session-1/tables"
    assert server.calls[1:] == [f"POST {url}/rows", f"PUT {url}/rows", f"POST {url}/query"]
    assert [json.loads(each.content) for each in server.requests[1:]] == [
        {"path": path, "rows": texts},
        {"path": path, "key": ["shop"], "rows": [{"shop": "Clogs", "price": 12, "note": None}]},
        {"path": path, "where": {"price": 12}},
    ]


@pytest.mark.anyio
async def test_files_with_async() -> None:
    bromate, server = connect_async(
        answer(SESSION),
        nothing(),
        httpx.Response(200, content=PNG),
        answer(NOT_FOUND, 404),
    )
    async with bromate:
        files = (await bromate.sessions.get("session-1")).files
        await files.write(ODD_PATH, PNG)
        assert await files.read(ODD_PATH) == PNG
        with pytest.raises(BromateFileNotFoundError):
            await files.remove("/no.csv")
    assert server.requests[1].content == PNG
    assert server.requests[2].url.params["path"] == ODD_PATH


@pytest.mark.anyio
async def test_does_the_same_with_async(waited: list[float]) -> None:
    bromate, server = connect_async(
        answer({}, 503),
        answer({"data": [BROWSER]}),
        answer(SESSION),
        handoff("waiting"),
        handoff("waiting"),
        handoff("declined"),
        nothing(),
        answer(PAGE),
        called([]),
    )
    async with bromate:
        [browser] = await bromate.browsers.list()
        async with await bromate.sessions.create(browser_id=browser.id) as session:
            asked = await session.handoffs.create(message="Sign in")
            assert (await asked.wait()).status == "declined"
        assert (await bromate.scrape(url="https://example.com")).title == "Not here"
        assert (await bromate.sites.call("gmail", "accounts")).result == []
    assert len(waited) == 2
    assert server.calls[2:] == [
        "POST /v1/sessions",
        "POST /v1/sessions/session-1/handoffs",
        "GET /v1/sessions/session-1/handoffs/handoff-1",
        "GET /v1/sessions/session-1/handoffs/handoff-1",
        "DELETE /v1/sessions/session-1",
        "POST /v1/scrape",
        "POST /v1/sites/gmail/accounts",
    ]
