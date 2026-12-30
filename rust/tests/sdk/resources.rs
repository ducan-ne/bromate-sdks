use std::error::Error;
use std::time::Duration;

use bromate::{
    ApiError, AskedRows, BrowserAccess, BrowserUpdate, FileRefusedReason, HandoffStatus,
    NewHandoff, NewRows, NewScrape, NewSession, NewSiteCall, PageNotReadReason, ScrapeFormat,
    Session, UpsertedRows, Value, json,
};

use crate::server::{
    Reply, Server, answer, browser, bytes, connect, handoff, nothing, retry_after, session,
    session_not_found,
};

#[tokio::test]
async fn objects_do_what_can_be_done_with_them() {
    let replies = [
        answer(200, json!({ "data": [browser()] })),
        answer(200, browser()),
        answer(200, browser()),
        nothing(),
    ];
    let (bromate, server) = connect(replies).await;
    for browser in bromate.browsers().list().await.unwrap() {
        assert_eq!(browser.created_at.to_string(), "2026-12-24T09:00:00Z");
        let renamed = browser.update(BrowserUpdate::new().name("Laptop"));
        // Nobody else has it any more, which isn't the same as saying nothing about it.
        let unshared = BrowserUpdate::new().shared(None);
        renamed.await.unwrap().update(unshared).await.unwrap();
        browser.remove().await.unwrap();
    }
    assert_eq!(
        server.calls(),
        [
            "GET /v1/browsers",
            "PATCH /v1/browsers/browser-1",
            "PATCH /v1/browsers/browser-1",
            "DELETE /v1/browsers/browser-1",
        ]
    );
    assert_eq!(server.body(1), json!({ "name": "Laptop" }));
    assert_eq!(server.body(2), json!({ "shared": null }));
}

#[tokio::test]
async fn takes_what_it_does_not_know() {
    let mut newer = browser();
    newer["access"] = json!("own");
    newer["color"] = json!("green");
    let (bromate, _server) = connect([answer(200, newer)]).await;
    let browser = bromate.browsers().get("browser-1").await.unwrap();
    assert_eq!(browser.access, BrowserAccess::Unknown("own".to_owned()));
}

#[tokio::test]
async fn keeps_secrets_out_of_logs() {
    let (bromate, _server) = connect([answer(200, session())]).await;
    assert!(!format!("{bromate:?}").contains("bromate_test"));
    let session = bromate.sessions().get("session-1").await.unwrap();
    assert!(session.cdp_url.contains("token=1"));
    assert!(!format!("{session:?}").contains("token"));
}

type Outcome = Result<&'static str, Box<dyn Error + Send + Sync>>;

async fn find_price(_: &Session) -> Outcome {
    Ok("12.50")
}

async fn find_nothing(_: &Session) -> Outcome {
    Err("The shop is closed".into())
}

#[tokio::test]
async fn a_session_ends_after_its_work() {
    let replies = [
        answer(200, session()),
        nothing(),
        answer(200, session()),
        session_not_found(),
        answer(200, session()),
        session_not_found(),
    ];
    let (bromate, server) = connect(replies).await;
    let new_session = NewSession::new("browser-1").title("Checking prices");
    let open = || bromate.sessions().create(new_session.clone());
    // It can go on elsewhere.
    let work = tokio::spawn(open().await.unwrap().scope(find_price));
    assert_eq!(work.await.unwrap().unwrap(), "12.50");
    let failed = open().await.unwrap().scope(find_nothing).await;
    assert_eq!(failed.unwrap_err().to_string(), "The shop is closed");
    // It was over already.
    let done = open().await.unwrap().scope(find_price).await;
    assert_eq!(done.unwrap(), "12.50");
    let calls = ["POST /v1/sessions", "DELETE /v1/sessions/session-1"];
    assert_eq!(server.calls(), calls.repeat(3));
    assert_eq!(
        server.body(0),
        json!({ "browserId": "browser-1", "title": "Checking prices" })
    );
}

#[tokio::test]
async fn waits_for_a_handoff() {
    let replies = [
        answer(200, session()),
        handoff("waiting", None),
        handoff("waiting", None),
        handoff("done", Some("Signed in")),
    ];
    let (bromate, server) = connect(replies).await;
    let session = bromate.sessions().get("session-1").await.unwrap();
    let handoff = session.handoffs().create(NewHandoff::new("Sign in"));
    let done = handoff.await.unwrap().wait().await.unwrap();
    assert_eq!(done.status, HandoffStatus::Done);
    assert_eq!(done.reason.as_deref(), Some("Signed in"));
    // It has nothing left to wait for.
    done.wait().await.unwrap();
    assert_eq!(
        server.calls()[1..],
        [
            "POST /v1/sessions/session-1/handoffs",
            "GET /v1/sessions/session-1/handoffs/handoff-1",
            "GET /v1/sessions/session-1/handoffs/handoff-1",
        ]
    );
}

#[tokio::test]
async fn the_client_itself_reads_a_page() {
    let page = json!({
        "browserId": "browser-1",
        "url": "https://example.com/",
        "statusCode": 404,
        "title": "Not here",
        "description": null,
        "language": "en",
        "links": [{ "url": "https://example.com/home", "text": "Home" }],
    });
    let not_read =
        json!({ "_tag": "PageNotRead", "reason": "not_a_page", "message": "It is a file." });
    let (bromate, server) = connect([answer(200, page), answer(422, not_read)]).await;
    let new_scrape = NewScrape::new("https://example.com")
        .formats([ScrapeFormat::Links, ScrapeFormat::RawHtml])
        .only_main_content(false)
        .timeout(5_000);
    let page = bromate.scrape(new_scrape).await.unwrap();
    assert_eq!((page.status_code, page.markdown), (Some(404), None));
    assert_eq!(page.links.unwrap()[0].text, "Home");
    let failed = bromate.scrape(NewScrape::new("https://example.com/a.pdf"));
    let bromate::Error::Api {
        error: ApiError::PageNotRead(not_read),
        ..
    } = failed.await.unwrap_err()
    else {
        panic!("It has an error of its own");
    };
    assert_eq!(not_read.reason, PageNotReadReason::NotAPage);
    assert_eq!(server.calls(), ["POST /v1/scrape"; 2]);
    assert_eq!(
        server.body(0),
        json!({
            "url": "https://example.com",
            "formats": ["links", "rawHtml"],
            "onlyMainContent": false,
            "timeout": 5000,
        })
    );
    assert_eq!(
        server.body(1),
        json!({ "url": "https://example.com/a.pdf" })
    );
}

fn called(result: Value) -> Reply {
    answer(
        200,
        json!({ "browserId": "browser-1", "sessionId": "session-1", "result": result }),
    )
}

#[tokio::test]
async fn calls_functions_of_sites() {
    let replies = [called(json!({ "threads": [] })), called(Value::Null)];
    let (bromate, server) = connect(replies).await;
    let list = NewSiteCall::new().args([json!({ "limit": 10 })]);
    let listed = bromate.sites().call("gmail", "list", list).await.unwrap();
    assert_eq!(listed.session_id, "session-1");
    assert_eq!(listed.result, json!({ "threads": [] }));
    let send = NewSiteCall::new()
        .args([json!("18c2f0"), json!({ "text": "Hi" })])
        .browser_id("browser-1")
        .confirmed(true);
    let sent = bromate.sites().call("gmail", "sendReply", send);
    assert!(sent.await.unwrap().result.is_null());
    assert_eq!(
        server.calls(),
        [
            "POST /v1/sites/gmail/list",
            "POST /v1/sites/gmail/sendReply"
        ]
    );
    assert_eq!(server.body(0), json!({ "args": [{ "limit": 10 }] }));
    assert_eq!(
        server.body(1),
        json!({
            "args": ["18c2f0", { "text": "Hi" }],
            "browserId": "browser-1",
            "confirmed": true,
        })
    );
}

#[tokio::test]
async fn sends_nothing_twice() {
    let maybe_sent = json!({ "_tag": "MaybeSent", "message": "Nobody knows whether it was sent." });
    let failures = [
        answer(422, maybe_sent),
        retry_after(503, "retry-after: 0\r\n"),
        Reply::Lost,
        Reply::Silence,
    ];
    let send = NewSiteCall::new().args([json!({ "to": "ada@example.com" })]);
    for (index, failure) in failures.into_iter().enumerate() {
        let server = Server::new([failure]).await;
        let client = server.client().timeout(Duration::from_millis(500));
        let bromate = client.build().unwrap();
        let error = bromate.sites().call("gmail", "send", send.clone()).await;
        let is_maybe_sent = matches!(
            error.unwrap_err(),
            bromate::Error::Api {
                error: ApiError::MaybeSent(_),
                ..
            }
        );
        assert_eq!(is_maybe_sent, index == 0);
        assert_eq!(server.calls().len(), 1);
    }
    // There was no room for it, so nothing was begun.
    let busy = retry_after(429, "retry-after: 0\r\n");
    let (bromate, server) = connect([busy, called(Value::Null)]).await;
    bromate.sites().call("gmail", "send", send).await.unwrap();
    assert_eq!(server.calls().len(), 2);
}

/// Isn't UTF-8.
const PNG: &[u8] = b"\x89PNG\r\n\x00\xff";

#[tokio::test]
async fn files_go_to_a_session_and_come_back_as_they_are() {
    let listed = json!({ "path": "/a.csv", "size": 8, "changedAt": "2026-12-24T09:00:00.000Z" });
    let replies = [
        answer(200, session()),
        retry_after(503, "retry-after: 0\r\n"),
        nothing(),
        nothing(),
        nothing(),
        bytes(200, PNG),
        bytes(200, b""),
        answer(200, json!({ "data": [listed] })),
        nothing(),
    ];
    let (bromate, server) = connect(replies).await;
    let session = bromate.sessions().get("session-1").await.unwrap();
    let files = session.files();
    // One that nobody would name so, with all that means something in an address.
    let odd_path = "/Größe & #1?/50%+.csv";
    files.write(odd_path, PNG).await.unwrap();
    files.write("/größe.txt", "größe").await.unwrap();
    files.write(".", []).await.unwrap();
    assert_eq!(files.read(odd_path).await.unwrap(), PNG);
    assert_eq!(files.read("/empty").await.unwrap(), b"");
    assert_eq!(files.list().await.unwrap().data[0].path, "/a.csv");
    files.remove(odd_path).await.unwrap();

    let content = "/v1/sessions/session-1/files/content?path=";
    let odd = format!("{content}%2FGr%C3%B6%C3%9Fe%20%26%20%231%3F%2F50%25%2B.csv");
    assert_eq!(
        server.calls()[1..],
        [
            format!("PUT {odd}"),
            format!("PUT {odd}"),
            format!("PUT {content}%2Fgr%C3%B6%C3%9Fe.txt"),
            format!("PUT {content}."),
            format!("GET {odd}"),
            format!("GET {content}%2Fempty"),
            "GET /v1/sessions/session-1/files".to_owned(),
            format!("DELETE {odd}"),
        ]
    );
    let sent = &server.received()[1..5];
    let bodies = sent.iter().map(|each| each.body.as_slice());
    assert!(bodies.eq([PNG, PNG, "größe".as_bytes(), b""]));
    for each in sent {
        assert_eq!(each.media_type.as_deref(), Some("application/octet-stream"));
    }
}

#[tokio::test]
async fn a_file_that_cannot_be_read_or_written_is_an_error_of_its_own() {
    let not_found =
        json!({ "_tag": "FileNotFound", "path": "/no.csv", "message": "There is no /no.csv." });
    let refused = json!({
        "_tag": "FileRefused",
        "path": "/downloads/a",
        "reason": "read_only",
        "message": "It stays.",
    });
    let (bromate, _server) = connect([answer(404, not_found), answer(422, refused)]).await;
    let files = bromate.sessions().files();
    let bromate::Error::Api {
        error: ApiError::FileNotFound(missing),
        ..
    } = files.read("session-1", "/no.csv").await.unwrap_err()
    else {
        panic!("It has an error of its own");
    };
    assert_eq!(missing.path, "/no.csv");
    let failed = files.write("session-1", "/downloads/a", PNG).await;
    let bromate::Error::Api {
        error: ApiError::FileRefused(refused),
        ..
    } = failed.unwrap_err()
    else {
        panic!("It has an error of its own");
    };
    assert_eq!(refused.reason, FileRefusedReason::ReadOnly);
}

#[tokio::test]
async fn asks_for_several_things_at_once() {
    let empty = || answer(200, json!({ "data": [] }));
    let (bromate, _server) = connect([empty(), empty()]).await;
    let (browsers, sessions) = tokio::join!(bromate.browsers().list(), bromate.sessions().list());
    assert!(browsers.unwrap().data.is_empty() && sessions.unwrap().data.is_empty());
}

#[tokio::test]
async fn rows_go_to_a_table_and_come_back_as_texts() {
    let replies = [
        answer(200, session()),
        answer(200, json!({ "added": 1, "updated": 0 })),
        answer(200, json!({ "added": 0, "updated": 1 })),
        answer(
            200,
            json!({ "rows": [{ "shop": "Clogs", "price": "12" }], "more": true }),
        ),
    ];
    let (bromate, server) = connect(replies).await;
    let session = bromate.sessions().get("session-1").await.unwrap();
    let path = "/workspace/prices.csv";
    let row = json!({ "shop": "Clogs", "price": 12, "note": null });
    let new_rows = NewRows::new(path, [row.clone()]);
    assert_eq!(session.tables().append(new_rows).await.unwrap().added, 1);
    let upserted = UpsertedRows::new(path, ["shop".to_owned()], [row.clone()]);
    let changed = session.tables().upsert(upserted).await.unwrap();
    assert_eq!((changed.added, changed.updated), (0, 1));
    let asked = AskedRows::new(path).where_(json!({ "price": 12 }));
    let found = session.tables().rows(asked).await.unwrap();
    assert_eq!((found.rows[0]["price"].as_str(), found.more), ("12", true));
    assert_eq!(
        server.calls()[1..],
        [
            "POST /v1/sessions/session-1/tables/rows",
            "PUT /v1/sessions/session-1/tables/rows",
            "POST /v1/sessions/session-1/tables/query",
        ]
    );
    assert_eq!(server.body(1), json!({ "path": path, "rows": [row] }));
    assert_eq!(
        server.body(2),
        json!({ "path": path, "key": ["shop"], "rows": [row] })
    );
    assert_eq!(
        server.body(3),
        json!({ "path": path, "where": { "price": 12 } })
    );
}
