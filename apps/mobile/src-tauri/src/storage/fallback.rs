//! Plain JSON map under the app local data directory — **desktop/dev only**, not for secrets in production.

use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};
use tauri::AppHandle;
use tauri::Manager;

use super::{StorageError, VEYON_CREDENTIAL_PREFIX};

#[derive(Debug, Serialize, Deserialize, Default)]
struct StoreFile {
  v: u32,
  entries: HashMap<String, String>,
}

fn store_path(app: &AppHandle) -> Result<PathBuf, StorageError> {
  let dir = app
    .path()
    .app_local_data_dir()
    .map_err(|e| StorageError::Msg(e.to_string()))?;
  Ok(dir.join("veyon-mobile-store.json"))
}

fn load(path: &PathBuf) -> Result<StoreFile, StorageError> {
  let raw = match fs::read_to_string(path) {
    Ok(s) => s,
    Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(StoreFile { v: 1, entries: HashMap::new() }),
    Err(e) => return Err(StorageError::Msg(e.to_string())),
  };
  let parsed: StoreFile = serde_json::from_str(&raw).unwrap_or_default();
  Ok(StoreFile {
    v: 1,
    entries: parsed.entries,
  })
}

fn save(path: &PathBuf, store: &StoreFile) -> Result<(), StorageError> {
  if let Some(parent) = path.parent() {
    fs::create_dir_all(parent).map_err(|e| StorageError::Msg(e.to_string()))?;
  }
  let payload = serde_json::to_string(store).map_err(|e| StorageError::Msg(e.to_string()))?;
  fs::write(path, payload).map_err(|e| StorageError::Msg(e.to_string()))?;
  Ok(())
}

pub fn read_secret(app: &AppHandle, key: &str) -> Result<Option<String>, StorageError> {
  let path = store_path(app)?;
  let store = load(&path)?;
  Ok(store.entries.get(key).cloned())
}

pub fn write_secret(app: &AppHandle, key: &str, value: &str) -> Result<(), StorageError> {
  let path = store_path(app)?;
  let mut store = load(&path)?;
  store.entries.insert(key.to_string(), value.to_string());
  save(&path, &store)
}

pub fn remove_secret(app: &AppHandle, key: &str) -> Result<(), StorageError> {
  let path = store_path(app)?;
  let mut store = load(&path)?;
  store.entries.remove(key);
  save(&path, &store)
}

pub fn clear_credential_secrets(app: &AppHandle) -> Result<(), StorageError> {
  let path = store_path(app)?;
  let mut store = load(&path)?;
  store.entries.retain(|k, _| !k.starts_with(VEYON_CREDENTIAL_PREFIX));
  save(&path, &store)
}
