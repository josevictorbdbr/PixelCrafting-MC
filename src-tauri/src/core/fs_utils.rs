use std::fs;
use std::path::Path;

use serde::Serialize;

use super::error::AppError;

/// Escreve em um arquivo temporario e renomeia por cima do destino, para
/// uma interrupcao nunca deixar um arquivo pela metade.
pub fn write_bytes_atomic(path: &Path, bytes: &[u8]) -> Result<(), AppError> {
    let tmp_path = path.with_extension("tmp");
    fs::write(&tmp_path, bytes)?;
    fs::rename(&tmp_path, path)?;
    Ok(())
}

pub fn write_json_atomic<T: Serialize + ?Sized>(path: &Path, value: &T) -> Result<(), AppError> {
    write_bytes_atomic(path, serde_json::to_string_pretty(value)?.as_bytes())
}

/// Envia uma pasta para a Lixeira do sistema.
pub fn move_to_trash(path: &Path) -> Result<(), AppError> {
    trash::delete(path).map_err(|err| AppError::TrashFailed { detail: err.to_string() })
}
