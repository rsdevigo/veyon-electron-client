mod storage;

use storage::{
  clear_credential_secrets, read_secret, remove_secret, write_secret,
};
use storage::validate::{assert_valid_secret_key, assert_valid_secret_value};
use tauri::AppHandle;

#[tauri::command]
fn secure_storage_read(app: AppHandle, key: String) -> Result<Option<String>, String> {
  assert_valid_secret_key(&key).map_err(|e| e.to_string())?;
  read_secret(&app, &key).map_err(|e| e.to_string())
}

#[tauri::command]
fn secure_storage_write(app: AppHandle, key: String, value: String) -> Result<(), String> {
  assert_valid_secret_key(&key).map_err(|e| e.to_string())?;
  assert_valid_secret_value(&value).map_err(|e| e.to_string())?;
  write_secret(&app, &key, &value).map_err(|e| e.to_string())
}

#[tauri::command]
fn secure_storage_remove(app: AppHandle, key: String) -> Result<(), String> {
  assert_valid_secret_key(&key).map_err(|e| e.to_string())?;
  remove_secret(&app, &key).map_err(|e| e.to_string())
}

#[tauri::command]
fn secure_storage_clear_credentials(app: AppHandle) -> Result<(), String> {
  clear_credential_secrets(&app).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![
      secure_storage_read,
      secure_storage_write,
      secure_storage_remove,
      secure_storage_clear_credentials,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
