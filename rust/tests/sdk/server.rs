use std::sync::{Arc, Mutex};

use bromate::{Client, ClientBuilder};
use serde_json::{Value, json};
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};

pub enum Reply {
    Answer {
        status: u16,
        headers: &'static str,
        body: Vec<u8>,
    },
    /// The connection is lost instead.
    Lost,
    /// Nothing comes.
    Silence,
}

pub fn bytes(status: u16, body: &[u8]) -> Reply {
    Reply::Answer {
        status,
        headers: "",
        body: body.to_owned(),
    }
}

pub fn text(status: u16, body: &str) -> Reply {
    bytes(status, body.as_bytes())
}

pub fn answer(status: u16, body: Value) -> Reply {
    text(status, &body.to_string())
}

pub fn nothing() -> Reply {
    text(204, "")
}

pub fn retry_after(status: u16, headers: &'static str) -> Reply {
    Reply::Answer {
        status,
        headers,
        body: b"{}".to_vec(),
    }
}

pub fn browser() -> Value {
    json!({
        "id": "browser-1",
        "ownerId": "user-1",
        "name": "Work laptop",
        "shared": null,
        "online": true,
        "private": false,
        "createdAt": "2026-12-24T09:00:00.000Z",
        "updatedAt": "2026-12-24T09:00:00.000Z",
        "access": "manage",
    })
}

pub fn session() -> Value {
    json!({
        "id": "session-1",
        "browserId": "browser-1",
        "title": "Checking prices",
        "connected": false,
        "createdAt": "2026-12-24T09:00:00.000Z",
        "cdpUrl": "wss://api.test/v1/sessions/session-1/cdp?token=1",
        "viewerUrl": "https://test/browsers/browser-1",
    })
}

pub fn session_not_found() -> Reply {
    let body = json!({ "_tag": "SessionNotFound", "id": "session-1", "message": "It is over." });
    answer(404, body)
}

pub fn handoff(status: &str, reason: Option<&str>) -> Reply {
    answer(
        200,
        json!({ "id": "handoff-1", "status": status, "reason": reason }),
    )
}

/// What came, what it says it is, and with which key.
#[derive(Clone)]
pub struct Received {
    pub call: String,
    pub media_type: Option<String>,
    pub authorization: Option<String>,
    pub body: Vec<u8>,
}

/// Bromate as it answers: with each reply in turn. Who asks for more is told so.
pub struct Server {
    pub url: String,
    requests: Arc<Mutex<Vec<Received>>>,
}

impl Server {
    pub async fn new(replies: impl IntoIterator<Item = Reply>) -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let requests = Arc::new(Mutex::new(Vec::new()));
        let mut replies = Vec::from_iter(replies).into_iter();
        let received = requests.clone();
        tokio::spawn(async move {
            let mut silent = Vec::new();
            loop {
                let (socket, _) = listener.accept().await.unwrap();
                let mut socket = BufReader::new(socket);
                let request = read(&mut socket).await;
                received.lock().unwrap().push(request);
                match replies
                    .next()
                    .unwrap_or(text(418, "There is no reply left"))
                {
                    Reply::Lost => {}
                    Reply::Silence => silent.push(socket),
                    Reply::Answer {
                        status,
                        headers,
                        body,
                    } => {
                        let length = body.len();
                        let head = format!("HTTP/1.1 {status} \r\nconnection: close\r\n{headers}");
                        let head = format!("{head}content-length: {length}\r\n\r\n");
                        socket.write_all(head.as_bytes()).await.unwrap();
                        socket.write_all(&body).await.unwrap();
                    }
                }
            }
        });
        Self { url, requests }
    }

    pub fn client(&self) -> ClientBuilder {
        Client::builder()
            .api_key("bromate_test")
            .base_url(&self.url)
    }

    pub fn calls(&self) -> Vec<String> {
        self.received()
            .into_iter()
            .map(|received| received.call)
            .collect()
    }

    pub fn received(&self) -> Vec<Received> {
        self.requests.lock().unwrap().clone()
    }

    pub fn body(&self, index: usize) -> Value {
        serde_json::from_slice(&self.received()[index].body).unwrap_or_default()
    }
}

pub async fn connect(replies: impl IntoIterator<Item = Reply>) -> (Client, Server) {
    let server = Server::new(replies).await;
    (server.client().build().unwrap(), server)
}

async fn read(socket: &mut BufReader<TcpStream>) -> Received {
    let mut lines = Vec::new();
    while lines.last().is_none_or(|line: &String| line != "\r\n") {
        let mut line = String::new();
        assert_ne!(socket.read_line(&mut line).await.unwrap(), 0);
        lines.push(line);
    }
    let header = |name| {
        lines
            .iter()
            .find_map(|line| line.trim_end().strip_prefix(name))
    };
    let length = header("content-length: ").map_or(0, |length| length.parse().unwrap());
    let mut body = vec![0; length];
    socket.read_exact(&mut body).await.unwrap();
    Received {
        // `GET /v1/browsers`
        call: lines[0].replace(" HTTP/1.1\r\n", ""),
        media_type: header("content-type: ").map(str::to_owned),
        authorization: header("authorization: ").map(str::to_owned),
        body,
    }
}
