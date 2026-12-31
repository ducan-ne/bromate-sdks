// Made from the public API of Bromate. What is changed here is lost the next time.

//! The objects as the API sends them.

use jiff::Timestamp;
use serde::Deserialize;

use super::types::{BrowserAccess, BrowserShared, HandoffStatus, SiteAccess, SiteFunction};

#[derive(Deserialize)]
pub(super) struct BrowserData {
    pub(super) id: String,
    #[serde(rename = "ownerId")]
    pub(super) owner_id: String,
    pub(super) name: String,
    pub(super) shared: Option<BrowserShared>,
    pub(super) online: bool,
    pub(super) private: bool,
    #[serde(rename = "createdAt")]
    pub(super) created_at: Timestamp,
    #[serde(rename = "updatedAt")]
    pub(super) updated_at: Timestamp,
    pub(super) access: BrowserAccess,
}

#[derive(Deserialize)]
pub(super) struct SessionData {
    pub(super) id: String,
    #[serde(rename = "browserId")]
    pub(super) browser_id: String,
    pub(super) title: String,
    pub(super) connected: bool,
    #[serde(rename = "createdAt")]
    pub(super) created_at: Timestamp,
    #[serde(rename = "cdpUrl")]
    pub(super) cdp_url: String,
    #[serde(rename = "viewerUrl")]
    pub(super) viewer_url: String,
}

#[derive(Deserialize)]
pub(super) struct DownloadData {
    pub(super) id: String,
    pub(super) filename: String,
    pub(super) size: Option<i64>,
    pub(super) url: Option<String>,
    pub(super) problem: Option<String>,
    #[serde(rename = "createdAt")]
    pub(super) created_at: Timestamp,
}

#[derive(Deserialize)]
pub(super) struct HandoffData {
    pub(super) id: String,
    pub(super) status: HandoffStatus,
    pub(super) reason: Option<String>,
}

#[derive(Deserialize)]
pub(super) struct SiteDescriptionData {
    pub(super) name: String,
    pub(super) title: String,
    pub(super) access: SiteAccess,
    pub(super) about: String,
    pub(super) functions: Vec<SiteFunction>,
}
