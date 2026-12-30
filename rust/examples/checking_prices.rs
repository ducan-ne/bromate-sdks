//! Opens a page in one of your browsers: `cargo run --example checking_prices -- <browser id>`.

use std::{env, error::Error};

use bromate::{Client, NewSession, Session};
use chromiumoxide::{Browser, handler::HandlerConfig};
use futures_util::StreamExt;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let bromate = Client::from_env()?;
    for browser in bromate.browsers().list().await? {
        let state = if browser.online { "online" } else { "offline" };
        println!("{}  {} ({state})", browser.id, browser.name);
    }

    let browser_id = env::args().nth(1).ok_or("Give the id of a browser.")?;
    let new_session = NewSession::new(browser_id).title("Checking prices");
    let session = bromate.sessions().create(new_session).await?;
    println!("Watch it at {}", session.viewer_url);
    session.scope(check_prices).await
}

async fn check_prices(session: &Session) -> Result<(), Box<dyn Error>> {
    let config = HandlerConfig {
        // It is someone's own browser, which goes on refusing wrong certificates.
        ignore_https_errors: false,
        ..HandlerConfig::default()
    };
    let (browser, mut handler) = Browser::connect_with_config(&session.cdp_url, config).await?;
    tokio::spawn(async move { while handler.next().await.is_some() {} });

    let page = browser.new_page("https://example.com").await?;
    println!("{}", page.get_title().await?.unwrap_or_default());
    Ok(())
}
