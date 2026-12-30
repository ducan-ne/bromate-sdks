use std::{fmt, io};

use reqwest::{
    StatusCode,
    header::{CONTENT_TYPE, HeaderMap},
};
use serde_json::Value;

use crate::ApiError;

pub type Result<T, E = Error> = std::result::Result<T, E>;

/// Whatever can go wrong.
#[non_exhaustive]
#[derive(Debug)]
pub enum Error {
    /// The client has no API key, or was given something that can't be used. The text says what.
    Config(String),
    /// This can't be an id, so nothing was sent.
    InvalidId(String),
    /// The file that was to be sent can't be read.
    File(io::Error),
    /// Bromate answered with an error.
    #[non_exhaustive]
    Api {
        /// Which one it is.
        error: ApiError,
        status: StatusCode,
        /// What the answer said, or its text when it isn't JSON.
        body: Value,
        headers: Box<HeaderMap>,
    },
    /// Bromate can't be reached, or the connection was lost before it answered.
    #[non_exhaustive]
    Connection {
        base_url: String,
        source: reqwest::Error,
    },
    /// Bromate didn't answer in time.
    Timeout(reqwest::Error),
    /// What answered may not be Bromate's API.
    #[non_exhaustive]
    UnexpectedAnswer {
        base_url: String,
        source: serde_json::Error,
    },
}

impl fmt::Display for Error {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Config(problem) => formatter.write_str(problem),
            Self::InvalidId(id) => write!(formatter, "{id:?} is no id."),
            Self::File(_) => formatter.write_str("The file can't be read."),
            Self::Api {
                status,
                body,
                headers,
                ..
            } => match message_in(body, headers) {
                Some(message) => formatter.write_str(message),
                None => write!(
                    formatter,
                    "Bromate answered with status {}.",
                    status.as_u16()
                ),
            },
            Self::Connection { base_url, .. } => {
                write!(formatter, "Bromate can't be reached at {base_url}.")
            }
            Self::Timeout(_) => formatter.write_str("Bromate didn't answer in time."),
            Self::UnexpectedAnswer { base_url, .. } => write!(
                formatter,
                "{base_url} answered with something else than expected. Is it Bromate's API?"
            ),
        }
    }
}

/// What an answer says for people. Where the parts of a file are put, the API answers with a text.
/// A page of something in between is none.
fn message_in<'a>(body: &'a Value, headers: &HeaderMap) -> Option<&'a str> {
    let media_type = headers.get(CONTENT_TYPE).map(|value| value.as_bytes());
    if media_type.is_some_and(|name| name.starts_with(b"text/plain")) {
        return body.as_str();
    }
    body["message"].as_str()
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Connection { source, .. } | Self::Timeout(source) => Some(source),
            Self::UnexpectedAnswer { source, .. } => Some(source),
            Self::File(source) => Some(source),
            Self::Config(_) | Self::InvalidId(_) | Self::Api { .. } => None,
        }
    }
}
