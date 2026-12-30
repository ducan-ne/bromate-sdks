use std::{env, fs, process, time::Duration};

use bromate::{ApiError, Client, Error, NewSiteCall, NewUpload, Result};
use serde_json::json;
use tokio::{net::TcpListener, time::Instant};

use crate::server::{Reply, Server, answer, connect, nothing, retry_after, session};

/// What one request takes.
const MOST: usize = 25_000_000;
const AT_ONCE: &str = "retry-after: 0\r\n";
const UPLOADS: &str = "POST /v1/sessions/session-1/files/uploads";
const CONTENT: &str = "PUT /v1/sessions/session-1/files/content?path=%2Ffilm.mp4";

/// More than one request takes. No two parts of it are the same.
fn film() -> Vec<u8> {
    (0..=MOST).map(|index| (index % 251) as u8).collect()
}

/// The addresses are on a server of their own.
fn upload_to(files: &Server, parts: usize, part_size: usize) -> Reply {
    let url = |part| format!("{}/film/{part}?token=signed", files.url);
    let urls = (1..=parts).map(url).collect::<Vec<_>>();
    answer(200, json!({ "partSize": part_size, "urls": urls }))
}

#[tokio::test]
async fn what_is_too_large_for_a_request_goes_in_parts_which_need_no_key() {
    let busy = || retry_after(503, AT_ONCE);
    let parts = Server::new([nothing(), busy(), nothing(), nothing()]).await;
    let (bromate, server) = connect([busy(), upload_to(&parts, 3, 10_000_000)]).await;
    let film = film();
    let sent = film.clone();
    // A program may do it next to other things.
    tokio::spawn(async move {
        let files = bromate.sessions().files();
        files.write("session-1", "/film.mp4", sent).await
    })
    .await
    .unwrap()
    .unwrap();
    // Making the upload twice does no harm.
    assert_eq!(server.calls(), [UPLOADS, UPLOADS]);
    let new_upload = json!({ "path": "/film.mp4", "size": MOST + 1 });
    assert_eq!(server.body(1), new_upload);
    let calls = [1, 2, 2, 3].map(|part| format!("PUT /film/{part}?token=signed"));
    assert_eq!(parts.calls(), calls);
    let received = parts.received();
    assert!(received.iter().all(|part| part.authorization.is_none()));
    let [first, failed, second, third] = &received[..] else {
        panic!("{} parts", received.len());
    };
    assert_eq!(first.body.len(), 10_000_000);
    assert!(failed.body == second.body);
    assert!([&first.body[..], &second.body, &third.body].concat() == film);
}

#[tokio::test]
async fn a_file_from_the_disk_goes_as_a_whole() {
    let path = env::temp_dir().join(format!("bromate-sdk-{}.mp4", process::id()));
    let film = film();
    fs::write(&path, &film).unwrap();
    let parts = Server::new([nothing(), nothing()]).await;
    let replies = [
        answer(200, session()),
        upload_to(&parts, 2, 20_000_000),
        nothing(),
        nothing(),
    ];
    let (bromate, server) = connect(replies).await;
    let session = bromate.sessions().get("session-1").await.unwrap();
    let file = fs::File::open(&path).unwrap();
    session.files().write("/film.mp4", file).await.unwrap();
    let received = parts.received();
    assert!([&received[0].body[..], &received[1].body].concat() == film);

    fs::write(&path, "short").unwrap();
    let file = tokio::fs::File::open(&path).await.unwrap();
    session.files().write("/film.mp4", file).await.unwrap();
    assert_eq!(server.calls()[2], CONTENT);
    assert_eq!(server.received()[2].body, b"short");

    let unreadable = fs::OpenOptions::new().append(true).open(&path).unwrap();
    let error = session.files().write("/film.mp4", unreadable).await;
    assert!(matches!(error, Err(Error::File(_))), "{error:?}");
    fs::remove_file(path).unwrap();
}

#[tokio::test]
async fn what_one_request_takes_goes_in_one() {
    let (bromate, server) = connect([nothing()]).await;
    let files = bromate.sessions().files();
    let most = vec![1; MOST];
    files.write("session-1", "/film.mp4", most).await.unwrap();
    let received = server.received();
    assert_eq!(received[0].call, CONTENT);
    assert_eq!(received[0].body.len(), MOST);
    let key = received[0].authorization.as_deref();
    assert_eq!(key, Some("Bearer bromate_test"));
}

#[tokio::test]
async fn a_part_or_an_upload_that_is_refused_says_why() {
    let gone = Reply::Answer {
        status: 403,
        headers: "content-type: text/plain; charset=utf-8\r\n",
        body: b"This link is not valid any more.".to_vec(),
    };
    let parts = Server::new([nothing(), gone]).await;
    let refused = json!({
        "_tag": "FileRefused",
        "path": "/film.mp4",
        "reason": "no_room",
        "message": "It is full.",
    });
    let replies = [upload_to(&parts, 3, 10_000_000), answer(422, refused)];
    let (bromate, _server) = connect(replies).await;
    let files = bromate.sessions().files();
    let error = files.write("session-1", "/film.mp4", film()).await;
    let error = error.unwrap_err();
    assert_eq!(error.to_string(), "This link is not valid any more.");
    assert!(matches!(error, Error::Api { status, .. } if status == 403));
    assert_eq!(parts.calls().len(), 2);

    let error = files.write("session-1", "/film.mp4", film()).await;
    let refused = |error: &ApiError| matches!(error, ApiError::FileRefused(_));
    assert!(matches!(error, Err(Error::Api { error, .. }) if refused(&error)));
}

#[tokio::test]
async fn an_upload_can_be_given_to_somebody_else_and_is_not_in_logs() {
    let parts = Server::new([Reply::Lost]).await;
    let server = Server::new([upload_to(&parts, 1, 100), upload_to(&parts, 1, 100_000_000)]).await;
    let bromate = server.client().max_retries(0).build().unwrap();
    let files = bromate.sessions().files();
    let new_upload = NewUpload::new("/film.mp4", 3);
    let upload = files.create_upload("session-1", new_upload).await.unwrap();
    let urls = [format!("{}/film/1?token=signed", parts.url)];
    assert_eq!((upload.part_size, &upload.urls[..]), (100, &urls[..]));
    assert!(!format!("{upload:?}").contains("signed"));
    // Nor is it in what goes wrong on the way there.
    let lost = files.write("session-1", "/film.mp4", film()).await;
    let lost = lost.unwrap_err();
    assert!(matches!(lost, Error::Connection { .. }), "{lost:?}");
    assert!(!format!("{lost:?}").contains("signed"));
}

/// How long it waits for an answer that doesn't come, in seconds. Nobody has to wait here: the
/// clock goes on by itself.
async fn waited(call: impl Future<Output = Result<()>>) -> u64 {
    let start = Instant::now();
    let error = call.await;
    assert!(matches!(error, Err(Error::Timeout(_))), "{error:?}");
    start.elapsed().as_secs()
}

#[tokio::test(start_paused = true)]
async fn files_and_functions_of_sites_have_ten_minutes_unless_one_says_another_time() {
    // Nobody takes what comes here. A server would be asked and left before it could read, as the
    // clock doesn't wait for the network.
    let silence = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", silence.local_addr().unwrap());
    for (timeout, expected) in [
        (None, [60, 600, 600, 600]),
        (Some(Duration::from_secs(5)), [5; 4]),
    ] {
        let mut client = Client::builder()
            .api_key("bromate_test")
            .base_url(&url)
            .max_retries(0);
        if let Some(timeout) = timeout {
            client = client.timeout(timeout);
        }
        let bromate = client.build().unwrap();
        let files = bromate.sessions().files();
        let list = async { files.list("session-1").await.map(drop) };
        let read = async { files.read("session-1", "/a").await.map(drop) };
        let write = files.write("session-1", "/a", "a");
        let accounts = bromate
            .sites()
            .call("gmail", "accounts", NewSiteCall::new());
        let call = async { accounts.await.map(drop) };
        let seconds = [
            waited(list).await,
            waited(read).await,
            waited(write).await,
            waited(call).await,
        ];
        assert_eq!(seconds, expected);
    }
}
