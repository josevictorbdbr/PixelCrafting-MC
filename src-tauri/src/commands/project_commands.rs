use std::path::Path;

use tauri::ipc::Response;
use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::project::{projects_root, ProjectDetails, ProjectManager, ProjectManifest, ProjectSummary};

/// Lista todos os projetos existentes em disco.
#[tauri::command]
pub fn list_projects(app: AppHandle) -> Result<Vec<ProjectSummary>, AppError> {
    let root = projects_root(&app)?;
    ProjectManager::list(&root)
}

/// Cria um projeto novo. `icon_path` e a imagem escolhida no dialogo nativo.
#[tauri::command(async)]
pub fn create_project(
    app: AppHandle,
    name: String,
    details: ProjectDetails,
    icon_path: Option<String>,
) -> Result<ProjectSummary, AppError> {
    let root = projects_root(&app)?;
    ProjectManager::create(&root, &name, details, icon_path.as_deref().map(Path::new))
}

/// Envia um projeto para a Lixeira.
#[tauri::command(async)]
pub fn delete_project(app: AppHandle, id: String) -> Result<(), AppError> {
    let root = projects_root(&app)?;
    ProjectManager::delete(&root, &id)
}

/// Abre um projeto (identificado pelo UUID interno), validando/reparando
/// sua estrutura de pastas antes de devolver o manifest ao frontend.
#[tauri::command]
pub fn open_project(app: AppHandle, id: String) -> Result<ProjectManifest, AppError> {
    let root = projects_root(&app)?;
    ProjectManager::open(&root, &id)
}

/// Atualiza descricao, versao do Minecraft e resolucao de um projeto.
#[tauri::command]
pub fn update_project(app: AppHandle, id: String, details: ProjectDetails) -> Result<ProjectManifest, AppError> {
    let root = projects_root(&app)?;
    ProjectManager::update(&root, &id, details)
}

/// Define (ou substitui) o icone do projeto a partir de um arquivo de imagem
/// escolhido pelo usuario (`source_path`, vindo do dialogo nativo).
#[tauri::command]
pub fn set_project_icon(app: AppHandle, id: String, source_path: String) -> Result<(), AppError> {
    let root = projects_root(&app)?;
    ProjectManager::set_icon(&root, &id, Path::new(&source_path))
}

/// Remove o icone do projeto, se existir.
#[tauri::command]
pub fn remove_project_icon(app: AppHandle, id: String) -> Result<(), AppError> {
    let root = projects_root(&app)?;
    ProjectManager::remove_icon(&root, &id)
}

/// Bytes do icone do projeto. Resposta vazia se ele nao tiver icone.
#[tauri::command]
pub fn read_project_icon(app: AppHandle, id: String) -> Result<Response, AppError> {
    let root = projects_root(&app)?;
    Ok(Response::new(ProjectManager::read_icon(&root, &id)?.unwrap_or_default()))
}
