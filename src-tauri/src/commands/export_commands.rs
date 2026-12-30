use std::path::Path;

use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::export::{ExportManager, ExportReport};
use crate::core::minecraft::McVersion;
use crate::core::project::projects_root;

/// Versoes do Minecraft aceitas pelo app, da mais antiga para a mais nova.
#[tauri::command]
pub fn list_minecraft_versions() -> &'static [McVersion] {
    McVersion::all()
}

/// Exporta o projeto como resource pack (.zip) pronto para o Minecraft, na
/// versao escolhida pelo usuario. `destination_path` vem do dialogo nativo
/// "Salvar como" no frontend.
#[tauri::command(async)]
pub fn export_project_as_resource_pack(
    app: AppHandle,
    project_id: String,
    mc_version: String,
    destination_path: String,
) -> Result<ExportReport, AppError> {
    let root = projects_root(&app)?;
    ExportManager::export(&root, &project_id, McVersion::from_id(&mc_version)?, Path::new(&destination_path))
}
