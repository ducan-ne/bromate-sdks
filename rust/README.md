# Bromate for Rust

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace, from your own programs: with the logins they have
there, while they watch, and with their help where a program gets stuck.

```sh
cargo add bromate
```

```rust,no_run
use std::error::Error;

use bromate::{Client, NewSession, Session};
use chromiumoxide::{Browser, handler::HandlerConfig};
use futures_util::StreamExt;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let bromate = Client::from_env()?; // The key is in BROMATE_API_KEY

    let browsers = bromate.browsers().list().await?;
    let online = browsers.into_iter().find(|browser| browser.online).ok_or("No browser is online.")?;

    let new_session = NewSession::new(online.id).title("Checking prices");
    let session = bromate.sessions().create(new_session).await?;
    session.scope(check_prices).await
}

async fn check_prices(session: &Session) -> Result<(), Box<dyn Error>> {
    let config = HandlerConfig { ignore_https_errors: false, ..HandlerConfig::default() };
    let (browser, mut handler) = Browser::connect_with_config(&session.cdp_url, config).await?;
    tokio::spawn(async move { while handler.next().await.is_some() {} });

    let page = browser.new_page("https://example.com").await?;
    println!("{:?}", page.get_title().await?);
    Ok(())
}
```

You make a key under “Who has access” in Bromate, where you also choose which browsers it is for and what it may do there.

[chromiumoxide](https://crates.io/crates/chromiumoxide) works in the browser over the session's `cdp_url`. That needs TLS, which
chromiumoxide only has when `async-tungstenite` is asked for it. With `ignore_https_errors: false` the browser goes on refusing wrong
certificates.

```toml
[dependencies]
async-tungstenite = { version = "0.32", features = ["tokio-rustls-platform-verifier"] }
chromiumoxide = "0.9"
futures-util = "0.3"
tokio = { version = "1", features = ["macros", "rt-multi-thread"] }
```

## Ending a session

`session.scope(work)` calls `work` with the session, ends it, and answers with what `work` answered. The session ends also when `work`
fails. With `session.end().await?` as the last line of a function, a `?` further up would leave it open. Call `end()` yourself where a
session isn't over at the end of a function.

Dropping a `Session` doesn't end it, as a request can't be awaited there. Nor does anything end it when the program panics, or when the
future of `scope` is dropped before it is done. It is over then ten minutes after the program disconnected. So put a time limit inside of
`work`, and not around `scope`.

## Reading a page

To know what a page says, you need no session:

```rust,no_run
use bromate::{Client, NewScrape, ScrapeFormat};

async fn read(bromate: &Client) -> bromate::Result<()> {
    let new_scrape = NewScrape::new("https://example.com").formats([ScrapeFormat::Markdown, ScrapeFormat::Links]);
    let page = bromate.scrape(new_scrape).await?;
    println!("{} {}", page.title, page.markdown.unwrap_or_default());
    Ok(())
}
```

It opens in the browser of a person, with their logins, and closes again. Give a `browser_id` when more than one is online. If
the page can't be read, the error is an `ApiError::PageNotRead`, whose `reason` says why.

## Sites

For sites such as Gmail, Slack and GitHub, there are [functions](https://bromate.co/docs/reference/site-functions). The browser asks the
site as its own pages do, with the login of the person who uses it. What they take and answer with is JSON, with `json!` and `Value` of
`serde_json`:

```rust,no_run
use bromate::{Client, NewSiteCall, json};

async fn search(bromate: &Client) -> bromate::Result<()> {
    let search = NewSiteCall::new().args([json!("from:ana is:unread"), json!({ "limit": 10 })]);
    let found = bromate.sites().call("gmail", "search", search).await?;
    for thread in found.result["threads"].as_array().into_iter().flatten() {
        println!("{} {}", thread["date"], thread["subject"]);
    }
    Ok(())
}
```

With a key that has to ask first, sending fails with `ApiError::NeedsConfirmation`. Ask a person, and make the same call with
`.confirmed(true)`. After `ApiError::MaybeSent`, or when the connection was lost, look on the site before you send again: the crate never
does that by itself.

## Sharing files with an agent

A session has files of its own, which the scripts of an agent work on. The agent needs the same key, and the session's id as the name of
its session:

```rust,no_run
use bromate::Session;

async fn cheapest(session: &Session, shoes: Vec<u8>) -> bromate::Result<Vec<u8>> {
    session.files().write("/in/shoes.csv", shoes).await?;
    // The agent works in the session.
    session.files().read("/cheapest.csv").await
}
```

`write` takes a text as well. There are also `list()` and `remove()`. They are there while the session is open, up to 1 GB each. A file
that isn't there is an `ApiError::FileNotFound`.

A large file doesn't have to be in memory. Give `write` a `File`, of the standard library or of Tokio. All of it is sent, from its
beginning, and at most 100 MB of it are in memory at a time:

```rust,no_run
use std::fs::File;

use bromate::Session;

async fn share(session: &Session) -> Result<(), Box<dyn std::error::Error>> {
    session.files().write("/film.mp4", File::open("film.mp4")?).await?;
    Ok(())
}
```

What is larger than 25 MB goes in parts, one after another, and a part that fails is sent again. For somebody else to send the file, such as
a person on a page of yours, `create_upload` makes the addresses for that, which need no key.

## Asking a person

```rust,no_run
use bromate::{HandoffStatus, NewHandoff, Session};

async fn sign_in(session: &Session) -> Result<(), Box<dyn std::error::Error>> {
    let handoff = session.handoffs().create(NewHandoff::new("Sign in to the shop")).await?;
    let answer = handoff.wait().await?;
    if answer.status != HandoffStatus::Done {
        return Err(format!("Nobody signed in: {:?}, {:?}", answer.status, answer.reason).into());
    }
    Ok(())
}
```

The members of the workspace are asked in the page the program used last. Stay connected while you wait. Nobody has to answer: after ten
minutes the `status` is `Expired`.

## Errors

Every call answers with a `bromate::Error` when it fails. What the API answers with is `Error::Api`, with its `status`, and each error it
documents is an `ApiError`:

```rust,no_run
use bromate::{ApiError, Client, Error, NewSession};

async fn open(bromate: &Client, browser_id: &str) -> bromate::Result<()> {
    match bromate.sessions().create(NewSession::new(browser_id)).await {
        Ok(session) => println!("Watch it at {}", session.viewer_url),
        Err(Error::Api { error: ApiError::BrowserOffline(_), .. }) => {
            println!("Try again when the browser is open.");
        }
        Err(error) => return Err(error),
    }
    Ok(())
}
```

`Error::Connection` says that Bromate can't be reached, and `Error::Timeout` that it didn't answer in time. `Error::File` is about a file of
yours that can't be read.

A request that fails is sent again twice, after half a second and a second, when the connection was lost or the API had an error of its own.
One that starts something is only sent again when the API was too busy to look at it, so nothing is started twice.

## Options

`Client::builder()` takes them, and `build()` makes the client:

| Option        | By default                                           | What                                                         |
| ------------- | ---------------------------------------------------- | ------------------------------------------------------------ |
| `api_key`     | `BROMATE_API_KEY`                                    | The key                                                      |
| `base_url`    | `BROMATE_BASE_URL`, or else `https://api.bromate.co` | Where the API is                                             |
| `timeout`     | A minute, and ten for files and functions of sites   | How long one try of a request may take                       |
| `max_retries` | `2`                                                  | How often a request that failed is sent again                |
| `headers`     |                                                      | Sent with every request                                      |
| `http_client` | A new one                                            | A `reqwest::Client`, for a proxy or certificates of your own |

To stop a call, drop its future. `tokio::time::timeout` does that after a while, tries and waiting included.

It runs on Tokio, with reqwest 0.13, and needs Rust 1.88 or later. Times are a [`Timestamp`](https://docs.rs/jiff/1/jiff/struct.Timestamp.html)
of jiff.
