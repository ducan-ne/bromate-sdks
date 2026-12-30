use std::io::{Result, SeekFrom};

use bytes::Bytes;
use tokio::fs::File;
use tokio::io::{AsyncReadExt, AsyncSeekExt};

/// What a file is to have in it: bytes, a text, or a [`File`](std::fs::File) on the disk. All of
/// that one is sent, from its beginning, and no more than a part of it is in memory at a time.
#[derive(Debug)]
pub struct FileContent(Content);

#[derive(Debug)]
enum Content {
    InMemory(Bytes),
    OnDisk(File),
}

impl FileContent {
    pub(crate) async fn size(&mut self) -> Result<u64> {
        match &mut self.0 {
            Content::InMemory(bytes) => Ok(bytes.len() as u64),
            Content::OnDisk(file) => file.seek(SeekFrom::End(0)).await,
        }
    }

    /// `size` bytes of it, which it has to have.
    pub(crate) async fn read(&mut self, start: u64, size: u64) -> Result<Bytes> {
        match &mut self.0 {
            Content::InMemory(bytes) => Ok(bytes.slice(start as usize..(start + size) as usize)),
            Content::OnDisk(file) => {
                file.seek(SeekFrom::Start(start)).await?;
                let mut part = Vec::with_capacity(size as usize);
                file.take(size).read_to_end(&mut part).await?;
                Ok(part.into())
            }
        }
    }
}

impl From<Vec<u8>> for FileContent {
    fn from(bytes: Vec<u8>) -> Self {
        Self(Content::InMemory(bytes.into()))
    }
}

impl From<&[u8]> for FileContent {
    fn from(bytes: &[u8]) -> Self {
        bytes.to_vec().into()
    }
}

impl<const N: usize> From<&[u8; N]> for FileContent {
    fn from(bytes: &[u8; N]) -> Self {
        bytes.to_vec().into()
    }
}

impl<const N: usize> From<[u8; N]> for FileContent {
    fn from(bytes: [u8; N]) -> Self {
        bytes.to_vec().into()
    }
}

impl From<String> for FileContent {
    fn from(text: String) -> Self {
        text.into_bytes().into()
    }
}

impl From<&str> for FileContent {
    fn from(text: &str) -> Self {
        text.as_bytes().into()
    }
}

impl From<std::fs::File> for FileContent {
    fn from(file: std::fs::File) -> Self {
        File::from_std(file).into()
    }
}

impl From<File> for FileContent {
    fn from(file: File) -> Self {
        Self(Content::OnDisk(file))
    }
}
