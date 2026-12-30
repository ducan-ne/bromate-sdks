#![doc = include_str!("../README.md")]
#![forbid(unsafe_code)]

mod client;
mod error;
mod file_content;
#[rustfmt::skip] // The generator writes it as it should be.
mod generated;
mod page;

pub use client::{Client, ClientBuilder};
pub use error::{Error, Result};
pub use file_content::FileContent;
pub use generated::*;
pub use page::Page;
/// What functions of sites take and answer.
pub use serde_json::{Value, json};
