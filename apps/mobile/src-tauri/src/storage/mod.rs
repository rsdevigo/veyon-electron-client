//! Secure credential storage: Android uses AES-GCM via Android Keystore; other targets use a dev JSON file.

pub mod validate;

#[cfg(target_os = "android")]
mod android;

#[cfg(not(target_os = "android"))]
mod fallback;

pub const VEYON_CREDENTIAL_PREFIX: &str = "veyon:credential:";

use thiserror::Error;

#[derive(Debug, Error)]
pub enum StorageError {
  #[error("{0}")]
  Msg(String),
}

#[cfg(target_os = "android")]
impl From<jni::errors::Error> for StorageError {
  fn from(value: jni::errors::Error) -> Self {
    StorageError::Msg(value.to_string())
  }
}

#[cfg(target_os = "android")]
pub use android::{clear_credential_secrets, read_secret, remove_secret, write_secret};

#[cfg(not(target_os = "android"))]
pub use fallback::{clear_credential_secrets, read_secret, remove_secret, write_secret};
