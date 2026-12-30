from typing import Any

import httpx
import pytest
from server import BROWSER, SESSION, Reply, Server, answer, session_not_found

import bromate as sdk
from bromate import Bromate


def connect(*replies: Reply, **options: Any) -> tuple[Bromate, Server]:
    server = Server(replies)
    http = httpx.Client(transport=server.transport)
    given: dict[str, Any] = {"api_key": "bromate_test", "base_url": "https://api.test", **options}
    return Bromate(http_client=http, **given), server


def down() -> Reply:
    return answer({"message": "Try later"}, 503)


def lost() -> Reply:
    return httpx.ReadError("The connection was lost")


def test_takes_key_and_address_from_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("BROMATE_API_KEY", raising=False)
    with pytest.raises(sdk.BromateError, match="Make one under “Who has access”"):
        Bromate()
    monkeypatch.setenv("BROMATE_API_KEY", "from-environment")
    monkeypatch.setenv("BROMATE_BASE_URL", "https://environment.test/")
    bromate, server = connect(answer({"data": []}), api_key=None, base_url=None)
    bromate.browsers.list()
    assert str(server.requests[0].url) == "https://environment.test/v1/browsers"
    assert server.requests[0].headers["authorization"] == "Bearer from-environment"


def test_an_id_leads_nowhere_else() -> None:
    bromate, server = connect(answer(BROWSER))
    bromate.browsers.get("a/b?c")
    assert server.calls == ["GET /v1/browsers/a%2Fb%3Fc"]
    nobody: Any = None
    for each in ("", ".", "..", nobody):
        with pytest.raises(sdk.BromateError, match="is no id"):
            bromate.sessions.end(each)
    assert len(server.requests) == 1


def test_errors_have_the_class_the_api_has_for_them() -> None:
    body = {"_tag": "BrowserNotFound", "id": "browser-1", "message": "There is no such browser."}
    bromate, _ = connect(answer(body, 404))
    with pytest.raises(sdk.BrowserNotFoundError, match="no such browser") as caught:
        bromate.browsers.get("browser-1")
    assert isinstance(caught.value, sdk.ApiError)
    assert (caught.value.status, caught.value.body) == (404, body)
    assert type(caught.value).__module__ == "bromate"


@pytest.mark.parametrize(
    ("reply", "status", "body", "message"),
    [
        (
            answer({"_tag": "New", "message": "New"}, 418),
            418,
            {"_tag": "New", "message": "New"},
            "New",
        ),
        (httpx.Response(404, html="<h1>Not here</h1>"), 404, "<h1>Not here</h1>", "status 404"),
        (httpx.Response(400), 400, None, "status 400"),
    ],
)
def test_errors_it_does_not_know(reply: Reply, status: int, body: object, message: str) -> None:
    bromate, _ = connect(reply)
    with pytest.raises(sdk.ApiError, match=message) as caught:
        bromate.browsers.list()
    assert type(caught.value) is sdk.ApiError
    assert (caught.value.status, caught.value.body) == (status, body)


def test_something_else_than_the_api_answers() -> None:
    bromate, server = connect(httpx.Response(200, text="<h1>Welcome</h1>"))
    with pytest.raises(sdk.BromateError, match=r"Is it Bromate's API\?"):
        bromate.browsers.list()
    assert len(server.requests) == 1


def test_sends_again_while_that_may_help(waited: list[float]) -> None:
    bromate, server = connect(down(), lost(), answer({"data": [BROWSER]}))
    assert [browser.name for browser in bromate.browsers.list()] == ["Work laptop"]
    assert len(server.requests) == 3
    assert 0.375 <= waited[0] <= 0.5 < 0.75 <= waited[1] <= 1


def test_gives_up() -> None:
    bromate, server = connect(lost(), lost(), lost())
    with pytest.raises(sdk.BromateConnectionError, match=r"can't be reached at https://api\.test"):
        bromate.browsers.list()
    assert server.left == []
    late, _ = connect(httpx.ReadTimeout("Late"), max_retries=0)
    with pytest.raises(sdk.BromateTimeoutError):
        late.browsers.list()


def test_makes_nothing_twice(waited: list[float]) -> None:
    for failure in (down(), lost()):
        bromate, server = connect(failure)
        with pytest.raises(sdk.BromateError):
            bromate.sessions.create(browser_id="browser-1")
        assert len(server.requests) == 1
    # It wasn't looked at.
    bromate, _ = connect(answer({}, 429, {"retry-after": "3"}), answer(SESSION))
    assert bromate.sessions.create(browser_id="browser-1").id == "session-1"
    assert waited == [3]
    busy, _ = connect(answer({}, 429, {"retry-after": "3600"}))
    with pytest.raises(sdk.ApiError):
        busy.browsers.list()


def test_has_ended_what_is_gone_the_next_time() -> None:
    bromate, _ = connect(lost(), session_not_found(), session_not_found())
    bromate.sessions.end("session-1")
    with pytest.raises(sdk.SessionNotFoundError):
        bromate.sessions.end("session-1")
