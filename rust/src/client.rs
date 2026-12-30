use std::{env, fmt, sync::Arc, time::Duration};

use bytes::Bytes;
use percent_encoding::{AsciiSet, NON_ALPHANUMERIC, utf8_percent_encode};
use reqwest::header::{ACCEPT, AUTHORIZATION, CONTENT_TYPE, HeaderMap, HeaderValue, RETRY_AFTER};
use reqwest::{Method, Request, RequestBuilder, StatusCode, Url};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use serde_json::Value;

use crate::generated::{BASE_URL, LARGEST_REQUEST};
use crate::{ApiError, Error, FileContent, Result, Upload};

const ACCEPTED: &str = "application/json, application/octet-stream";
const MINUTE: Duration = Duration::from_secs(60);
const FIRST_DELAY: Duration = Duration::from_millis(500);
const LONGEST_DELAY: Duration = Duration::from_secs(8);
/// A server that asks for more than this gets its error returned instead.
const LONGEST_WAIT: Duration = MINUTE;
pub(crate) const POLL_EVERY: Duration = Duration::from_secs(2);

/// What isn't escaped in a path or a query.
const ESCAPED: &AsciiSet = &NON_ALPHANUMERIC
    .remove(b'-')
    .remove(b'.')
    .remove(b'_')
    .remove(b'~');

/// Bromate, as one key sees it. Its clones share their connections, so one client is enough for a
/// program.
#[derive(Clone)]
pub struct Client {
    settings: Arc<Settings>,
}

struct Settings {
    http: reqwest::Client,
    base_url: String,
    headers: HeaderMap,
    timeout: Option<Duration>,
    max_retries: u32,
}

/// What a [`Client`] is made with.
#[derive(Clone)]
pub struct ClientBuilder {
    api_key: Option<String>,
    base_url: Option<String>,
    timeout: Option<Duration>,
    max_retries: u32,
    headers: HeaderMap,
    http_client: Option<reqwest::Client>,
}

impl ClientBuilder {
    /// A key from “Who has access” in Bromate. `BROMATE_API_KEY` in the environment by default.
    pub fn api_key(mut self, api_key: impl Into<String>) -> Self {
        self.api_key = Some(api_key.into());
        self
    }

    /// Where the API is. `BROMATE_BASE_URL` in the environment by default, and else
    /// <https://api.bromate.co>.
    pub fn base_url(mut self, base_url: impl Into<String>) -> Self {
        self.base_url = Some(base_url.into());
        self
    }

    /// How long one try of a request may take. By default ten minutes for the content of files and
    /// for functions of sites, and a minute for everything else.
    pub fn timeout(mut self, timeout: Duration) -> Self {
        self.timeout = Some(timeout);
        self
    }

    /// How often a request that failed is sent again when that may help. Twice by default.
    pub fn max_retries(mut self, max_retries: u32) -> Self {
        self.max_retries = max_retries;
        self
    }

    /// Sent with every request.
    pub fn headers(mut self, headers: HeaderMap) -> Self {
        self.headers = headers;
        self
    }

    /// What sends the requests, for a proxy or certificates of your own.
    pub fn http_client(mut self, http_client: reqwest::Client) -> Self {
        self.http_client = Some(http_client);
        self
    }

    /// Makes the client. It sends nothing yet.
    ///
    /// # Errors
    ///
    /// [`Error::Config`] without an API key, or when something it was given can't be used.
    pub fn build(self) -> Result<Client> {
        let api_key = given(self.api_key, "BROMATE_API_KEY").ok_or_else(|| {
            Error::Config(
                "There is no API key. Make one under “Who has access” in Bromate, and give it as \
                 `api_key` or in BROMATE_API_KEY."
                    .to_owned(),
            )
        })?;
        let mut authorization = HeaderValue::try_from(format!("Bearer {api_key}"))
            .map_err(|_| Error::Config("The API key has characters no key has.".to_owned()))?;
        authorization.set_sensitive(true);
        let mut headers = HeaderMap::from_iter([
            (ACCEPT, HeaderValue::from_static(ACCEPTED)),
            (AUTHORIZATION, authorization),
        ]);
        headers.extend(self.headers);

        let base_url = given(self.base_url, "BROMATE_BASE_URL");
        let base_url = base_url
            .as_deref()
            .unwrap_or(BASE_URL)
            .trim_end_matches('/');
        if !Url::parse(base_url).is_ok_and(|url| matches!(url.scheme(), "http" | "https")) {
            return Err(Error::Config(format!(
                "{base_url:?} is no address of an API."
            )));
        }

        let http = match self.http_client {
            Some(http) => http,
            None => reqwest::Client::builder()
                .user_agent(concat!("bromate-rust/", env!("CARGO_PKG_VERSION")))
                .build()
                .map_err(|error| Error::Config(format!("Requests can't be sent: {error}.")))?,
        };
        Ok(Client {
            settings: Arc::new(Settings {
                http,
                base_url: base_url.to_owned(),
                headers,
                timeout: self.timeout,
                max_retries: self.max_retries,
            }),
        })
    }
}

/// What the program gave, or else the environment. What is empty isn't given.
fn given(value: Option<String>, name: &str) -> Option<String> {
    let is_given = |value: &String| !value.is_empty();
    value
        .filter(is_given)
        .or_else(|| env::var(name).ok().filter(is_given))
}

impl Client {
    /// A client with the key in `BROMATE_API_KEY`.
    ///
    /// # Errors
    ///
    /// [`Error::Config`] when there is none.
    pub fn from_env() -> Result<Self> {
        Self::builder().build()
    }

    /// For a key from elsewhere, and other options.
    pub fn builder() -> ClientBuilder {
        ClientBuilder {
            api_key: None,
            base_url: None,
            timeout: None,
            max_retries: 2,
            headers: HeaderMap::new(),
            http_client: None,
        }
    }

    pub(crate) async fn request<Answer: DeserializeOwned>(
        &self,
        method: Method,
        path: &str,
    ) -> Result<Answer> {
        self.read(self.send(self.prepare(method, path)).await?)
    }

    pub(crate) async fn request_with<Answer: DeserializeOwned>(
        &self,
        method: Method,
        path: &str,
        body: &impl Serialize,
    ) -> Result<Answer> {
        self.read(self.send(self.prepare(method, path).json(body)).await?)
    }

    /// The same for what may take minutes until it is answered.
    pub(crate) async fn request_patiently<Answer: DeserializeOwned>(
        &self,
        method: Method,
        path: &str,
        body: &impl Serialize,
    ) -> Result<Answer> {
        let request = self.prepare(method, path).json(body);
        self.read(self.send(self.for_minutes(request)).await?)
    }

    /// The same for what does no harm when it is done twice.
    pub(crate) async fn request_repeatable<Answer: DeserializeOwned>(
        &self,
        method: Method,
        path: &str,
        body: &impl Serialize,
    ) -> Result<Answer> {
        let request = self.prepare(method, path).json(body);
        self.read(self.send_repeatable(request).await?)
    }

    /// For an answer that isn't JSON.
    pub(crate) async fn download(&self, method: Method, path: &str) -> Result<Vec<u8>> {
        let request = self.prepare(method, path);
        self.send(self.for_minutes(request)).await
    }

    /// Sends a file in one request, or in parts if it is too large for that. `create_upload` says
    /// where those go.
    pub(crate) async fn write(
        &self,
        path: &str,
        mut file: FileContent,
        create_upload: impl AsyncFnOnce(i64) -> Result<Upload>,
    ) -> Result<()> {
        let size = file.size().await.map_err(Error::File)?;
        if size <= LARGEST_REQUEST {
            let all = file.read(0, size).await.map_err(Error::File)?;
            return self.put(self.prepare(Method::PUT, path), all).await;
        }
        let upload = create_upload(size as i64).await?;
        let mut headers = self.settings.headers.clone();
        // The address is enough, and may be somebody else's.
        headers.remove(AUTHORIZATION);
        for (index, url) in upload.urls.iter().enumerate() {
            let start = index as u64 * upload.part_size as u64;
            let left = size - start;
            let part = file.read(start, left.min(upload.part_size as u64)).await;
            let part = part.map_err(Error::File)?;
            let request = self.settings.http.put(url).headers(headers.clone());
            self.put(request, part).await?;
        }
        Ok(())
    }

    async fn put(&self, request: RequestBuilder, data: Bytes) -> Result<()> {
        let request = request
            .header(CONTENT_TYPE, "application/octet-stream")
            .body(data);
        self.send(self.for_minutes(request)).await?;
        Ok(())
    }

    fn prepare(&self, method: Method, path: &str) -> RequestBuilder {
        let settings = &self.settings;
        settings
            .http
            .request(method, format!("{}{path}", settings.base_url))
            .headers(settings.headers.clone())
            .timeout(settings.timeout.unwrap_or(MINUTE))
    }

    fn for_minutes(&self, request: RequestBuilder) -> RequestBuilder {
        request.timeout(self.settings.timeout.unwrap_or(10 * MINUTE))
    }

    /// Sends a request, and sends it again while that may help. One with `POST` makes something,
    /// which isn't to be there twice.
    async fn send(&self, request: RequestBuilder) -> Result<Vec<u8>> {
        let request = request.build().map_err(|error| self.failure(error))?;
        let can_repeat = request.method() != Method::POST;
        self.send_again(request, can_repeat).await
    }

    async fn send_repeatable(&self, request: RequestBuilder) -> Result<Vec<u8>> {
        let request = request.build().map_err(|error| self.failure(error))?;
        self.send_again(request, true).await
    }

    async fn send_again(&self, request: Request, can_repeat: bool) -> Result<Vec<u8>> {
        let method = request.method();
        let mut retries = 0;
        loop {
            let again = request.try_clone().expect("Its body is in memory");
            let error = match self.try_once(again).await {
                Ok(answer) => return Ok(answer),
                Err(error) => error,
            };
            // The try before did it, and its answer was lost.
            if retries > 0 && method == Method::DELETE && is_not_found(&error) {
                return Ok(Vec::new());
            }
            let Some(delay) = self.delay_after(can_repeat, &error, retries) else {
                return Err(error);
            };
            tokio::time::sleep(delay).await;
            retries += 1;
        }
    }

    fn read<Answer: DeserializeOwned>(&self, body: Vec<u8>) -> Result<Answer> {
        json_in(&body)
            .and_then(serde_json::from_value)
            .map_err(|error| self.unexpected(error))
    }

    async fn try_once(&self, request: Request) -> Result<Vec<u8>> {
        let failure = |error| self.failure(error);
        let response = self.settings.http.execute(request).await.map_err(failure)?;
        let status = response.status();
        let headers = Box::new(response.headers().clone());
        let body = response.bytes().await.map_err(failure)?;
        if status.is_success() {
            return Ok(body.into());
        }
        let body = json_in(&body).unwrap_or_else(|_| String::from_utf8_lossy(&body).into());
        Err(Error::Api {
            error: ApiError::deserialize(&body).unwrap_or(ApiError::Unknown),
            status,
            body,
            headers,
        })
    }

    fn failure(&self, error: reqwest::Error) -> Error {
        // Whoever has the address of a part can put something there, so it isn't for logs.
        let error = error.without_url();
        if error.is_timeout() {
            return Error::Timeout(error);
        }
        Error::Connection {
            base_url: self.settings.base_url.clone(),
            source: error,
        }
    }

    fn unexpected(&self, error: serde_json::Error) -> Error {
        Error::UnexpectedAnswer {
            base_url: self.settings.base_url.clone(),
            source: error,
        }
    }

    /// How long to wait before the next try, if there is to be one.
    fn delay_after(&self, can_repeat: bool, error: &Error, retries: u32) -> Option<Duration> {
        if retries >= self.settings.max_retries || !may_help(can_repeat, error) {
            return None;
        }
        if let Some(asked) = retry_after(error) {
            return (asked <= LONGEST_WAIT).then_some(asked);
        }
        // Longer each time, and not the same for all who wait.
        let delay = FIRST_DELAY.saturating_mul(2_u32.saturating_pow(retries));
        Some(
            delay
                .min(LONGEST_DELAY)
                .mul_f64(0.75 + fastrand::f64() / 4.0),
        )
    }
}

fn json_in(body: &[u8]) -> serde_json::Result<Value> {
    if body.is_empty() {
        return Ok(Value::Null);
    }
    serde_json::from_slice(body)
}

/// One that makes something may have made it, unless Bromate says it didn't even look.
fn may_help(can_repeat: bool, error: &Error) -> bool {
    match error {
        Error::Api { status, .. } if *status == StatusCode::TOO_MANY_REQUESTS => true,
        Error::Api { status, .. } => status.is_server_error() && can_repeat,
        Error::Connection { .. } | Error::Timeout(_) => can_repeat,
        _ => false,
    }
}

fn retry_after(error: &Error) -> Option<Duration> {
    let Error::Api { headers, .. } = error else {
        return None;
    };
    let seconds = headers.get(RETRY_AFTER)?.to_str().ok()?.parse().ok()?;
    Duration::try_from_secs_f64(seconds).ok()
}

fn is_not_found(error: &Error) -> bool {
    matches!(error, Error::Api { status, .. } if *status == StatusCode::NOT_FOUND)
}

/// Ending something that is over already is no error.
pub(crate) fn unless_over(ended: Result<()>) -> Result<()> {
    match ended {
        Err(error) if is_not_found(&error) => Ok(()),
        ended => ended,
    }
}

/// A path with ids in it. One that is empty, or goes up, would lead somewhere else.
pub(crate) fn path_of(template: &str, ids: &[&str]) -> Result<String> {
    let mut path = template.to_owned();
    for &id in ids {
        if matches!(id, "" | "." | "..") {
            return Err(Error::InvalidId(id.to_owned()));
        }
        path = path.replacen("{}", &utf8_percent_encode(id, ESCAPED).to_string(), 1);
    }
    Ok(path)
}

/// What follows a path. Whatever is in the values arrives as it is.
pub(crate) fn query_of(values: &[(&str, &str)]) -> String {
    let pairs = values
        .iter()
        .map(|(name, value)| format!("{name}={}", utf8_percent_encode(value, ESCAPED)));
    format!("?{}", pairs.collect::<Vec<_>>().join("&"))
}

impl fmt::Debug for Client {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Client")
            .field("base_url", &self.settings.base_url)
            .finish_non_exhaustive()
    }
}

impl fmt::Debug for ClientBuilder {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("ClientBuilder")
            .field("base_url", &self.base_url)
            .field("timeout", &self.timeout)
            .field("max_retries", &self.max_retries)
            .finish_non_exhaustive()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn waits_longer_each_time() {
        let client = Client::builder().api_key("bromate_test").max_retries(9);
        let client = client.build().unwrap();
        let down = Error::Api {
            error: ApiError::Unknown,
            status: StatusCode::SERVICE_UNAVAILABLE,
            body: Value::Null,
            headers: Box::default(),
        };
        for (retries, longest) in [(0, 0.5), (1, 1.0), (4, 8.0), (8, 8.0)] {
            let delay = client.delay_after(true, &down, retries).unwrap();
            assert!((longest * 0.75..=longest).contains(&delay.as_secs_f64()));
        }
        assert_eq!(client.delay_after(true, &down, 9), None);
    }
}
