use std::time::Duration;

use bromate::{ApiError, Client, Error, NewSession};
use serde_json::{Value, json};

use crate::server::{
    Reply, Server, answer, browser, connect, retry_after, session, session_not_found, text,
};

const AT_ONCE: &str = "retry-after: 0\r\n";

#[tokio::test]
async fn an_id_leads_nowhere_else() {
    let (bromate, server) = connect([answer(200, browser())]).await;
    bromate.browsers().get("a/b?c").await.unwrap();
    for id in ["", ".", ".."] {
        let error = bromate.sessions().end(id).await.unwrap_err();
        assert!(matches!(error, Error::InvalidId(refused) if refused == id));
    }
    assert_eq!(server.calls(), ["GET /v1/browsers/a%2Fb%3Fc"]);
}

#[tokio::test]
async fn says_which_error_of_the_api_it_was() {
    let said =
        json!({ "_tag": "BrowserNotFound", "id": "browser-1", "message": "No such browser." });
    let (bromate, _server) = connect([answer(404, said.clone())]).await;
    let error = bromate.browsers().get("browser-1").await.unwrap_err();
    assert_eq!(error.to_string(), "No such browser.");
    let Error::Api {
        error: ApiError::BrowserNotFound(not_found),
        status,
        body,
        ..
    } = error
    else {
        panic!("{error:?}");
    };
    assert_eq!(not_found.id, "browser-1");
    assert_eq!((status.as_u16(), body), (404, said));
}

#[tokio::test]
async fn has_a_place_for_errors_it_does_not_know() {
    let new = json!({ "_tag": "New", "message": "New" });
    let page = "<h1>Not here</h1>";
    for (reply, expected_status, expected_body, message) in [
        (answer(418, new.clone()), 418, new, "New"),
        (
            text(404, page),
            404,
            json!(page),
            "Bromate answered with status 404.",
        ),
        (
            text(400, ""),
            400,
            Value::Null,
            "Bromate answered with status 400.",
        ),
    ] {
        let (bromate, _server) = connect([reply]).await;
        let error = bromate.browsers().list().await.unwrap_err();
        assert_eq!(error.to_string(), message);
        assert!(matches!(
            error,
            Error::Api { error: ApiError::Unknown, status, body, .. }
                if status == expected_status && body == expected_body
        ));
    }
}

#[tokio::test]
async fn says_when_something_else_than_the_api_answers() {
    let (bromate, server) = connect([text(200, "<h1>Welcome</h1>")]).await;
    let error = bromate.browsers().list().await.unwrap_err();
    assert!(matches!(error, Error::UnexpectedAnswer { .. }));
    assert!(error.to_string().ends_with("Is it Bromate's API?"));
    assert_eq!(server.calls().len(), 1);
}

#[tokio::test]
async fn sends_again_while_that_may_help() {
    let replies = [
        Reply::Lost,
        retry_after(503, AT_ONCE),
        answer(200, json!({ "data": [browser()] })),
    ];
    let (bromate, server) = connect(replies).await;
    let browsers = bromate.browsers().list().await.unwrap();
    assert_eq!(browsers.data[0].name, "Work laptop");
    assert_eq!(server.calls().len(), 3);
}

#[tokio::test]
async fn gives_up() {
    let server = Server::new([Reply::Lost, Reply::Silence]).await;
    let client = server.client().max_retries(0);
    let bromate = client.timeout(Duration::from_millis(200)).build().unwrap();
    let error = bromate.browsers().list().await.unwrap_err();
    assert!(matches!(error, Error::Connection { .. }), "{error:?}");
    assert!(error.to_string().contains(&server.url));
    let error = bromate.browsers().list().await.unwrap_err();
    assert!(matches!(error, Error::Timeout(_)), "{error:?}");
}

#[tokio::test]
async fn makes_nothing_twice() {
    for failure in [retry_after(503, AT_ONCE), Reply::Lost] {
        let (bromate, server) = connect([failure]).await;
        let new_session = NewSession::new("browser-1");
        bromate.sessions().create(new_session).await.unwrap_err();
        assert_eq!(server.calls().len(), 1);
    }
    // It wasn't looked at.
    let (bromate, _server) = connect([retry_after(429, AT_ONCE), answer(200, session())]).await;
    let new_session = NewSession::new("browser-1");
    let session = bromate.sessions().create(new_session).await.unwrap();
    assert_eq!(session.id, "session-1");
}

#[tokio::test]
async fn does_not_wait_an_hour() {
    let (bromate, server) = connect([retry_after(429, "retry-after: 3600\r\n")]).await;
    bromate.browsers().list().await.unwrap_err();
    assert_eq!(server.calls().len(), 1);
}

#[tokio::test]
async fn has_ended_what_is_gone_the_next_time() {
    let replies = [Reply::Lost, session_not_found(), session_not_found()];
    let (bromate, _server) = connect(replies).await;
    bromate.sessions().end("session-1").await.unwrap();
    let error = bromate.sessions().end("session-1").await.unwrap_err();
    assert!(matches!(
        error,
        Error::Api {
            error: ApiError::SessionNotFound(_),
            ..
        }
    ));
}

#[test]
fn refuses_what_is_no_address() {
    let client = Client::builder().api_key("bromate_test");
    let error = client.base_url("localhost:3000").build().unwrap_err();
    assert!(matches!(error, Error::Config(_)));
}
