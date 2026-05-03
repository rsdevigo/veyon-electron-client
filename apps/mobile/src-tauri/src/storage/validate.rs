use super::StorageError;

const MAX_KEY_LEN: usize = 256;
const MAX_VALUE_UTF8_BYTES: usize = 256 * 1024;

fn invalid_key() -> StorageError {
  StorageError::Msg("Chave de armazenamento inválida.".into())
}

fn value_too_large() -> StorageError {
  StorageError::Msg("Valor demasiado grande.".into())
}

pub fn assert_valid_secret_key(key: &str) -> Result<(), StorageError> {
  if key.is_empty() || key.len() > MAX_KEY_LEN {
    return Err(invalid_key());
  }
  let ok = key
    .chars()
    .all(|c| c.is_ascii_alphanumeric() || matches!(c, ':' | '_' | '/' | '.' | '-'));
  if !ok {
    return Err(invalid_key());
  }
  Ok(())
}

pub fn assert_valid_secret_value(value: &str) -> Result<(), StorageError> {
  if value.as_bytes().len() > MAX_VALUE_UTF8_BYTES {
    return Err(value_too_large());
  }
  Ok(())
}
