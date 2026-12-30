use std::path::{Path, PathBuf};

use tauri::ipc::{InvokeBody, Request, Response};
use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::minecraft::McVersion;
use crate::core::project::{projects_root, ProjectManager};
use crate::core::texture::{decode_save, encode, TextureLayers, TextureList, TextureManager, TextureOption, TextureSummary};

// Os commands sao `async` para rodarem fora da thread da janela: ler e
// gravar PNGs grandes nao pode congelar a interface.

fn project_dir(app: &AppHandle, project_id: &str) -> Result<PathBuf, AppError> {
    ProjectManager::dir_by_id(&projects_root(app)?, project_id)
}

/// Pasta e versao do Minecraft de um projeto.
fn project_target(app: &AppHandle, project_id: &str) -> Result<(PathBuf, &'static McVersion), AppError> {
    let root = projects_root(app)?;
    let manifest = ProjectManager::open(&root, project_id)?;
    let version = McVersion::from_id(&manifest.mc_version)?;
    Ok((ProjectManager::dir_by_id(&root, project_id)?, version))
}

/// Tamanho em bytes de um arquivo (o frontend avisa antes de importar uma
/// imagem pesada demais para pixel art).
#[tauri::command]
pub fn file_size_bytes(path: String) -> Result<u64, AppError> {
    TextureManager::file_size_bytes(&path)
}

#[tauri::command(async)]
pub fn list_textures(app: AppHandle, project_id: String) -> Result<TextureList, AppError> {
    TextureManager::list(&project_dir(&app, &project_id)?)
}

#[tauri::command]
pub fn create_texture(
    app: AppHandle,
    project_id: String,
    category: String,
    name: String,
    width: u32,
    height: u32,
) -> Result<TextureSummary, AppError> {
    let dir = project_dir(&app, &project_id)?;
    let created = TextureManager::create(&dir, &category, &name, width, height)?;
    ProjectManager::touch(&dir);
    Ok(created)
}

/// Nomes de textura do Minecraft para uma categoria, na versao do projeto.
#[tauri::command(async)]
pub fn list_texture_options(
    app: AppHandle,
    project_id: String,
    category: String,
) -> Result<Vec<TextureOption>, AppError> {
    let (dir, version) = project_target(&app, &project_id)?;
    TextureManager::list_options(&dir, &category, version)
}

/// Camadas com pixels, no formato binario de `layer_codec`.
#[tauri::command(async)]
pub fn load_texture_layers(
    app: AppHandle,
    project_id: String,
    category: String,
    name: String,
) -> Result<Response, AppError> {
    let layers = TextureManager::load_layers(&project_dir(&app, &project_id)?, &category, &name)?;
    Ok(Response::new(encode(&layers)?))
}

/// Grava o estado completo das camadas. O corpo e binario e traz o destino
/// no cabecalho (ver `layer_codec`).
#[tauri::command(async)]
pub fn save_texture_layers(app: AppHandle, request: Request<'_>) -> Result<(), AppError> {
    let (dir, category, name, layers) = read_save_request(&app, &request)?;
    TextureManager::save_layers(&dir, &category, &name, &layers)?;
    ProjectManager::touch(&dir);
    Ok(())
}

/// "Salvar como": mesmo corpo de `save_texture_layers`, mas cria uma textura
/// nova em vez de sobrescrever.
#[tauri::command(async)]
pub fn save_texture_layers_as(app: AppHandle, request: Request<'_>) -> Result<TextureSummary, AppError> {
    let (dir, category, name, layers) = read_save_request(&app, &request)?;
    let created = TextureManager::save_layers_as(&dir, &category, &name, &layers)?;
    ProjectManager::touch(&dir);
    Ok(created)
}

fn read_save_request(
    app: &AppHandle,
    request: &Request<'_>,
) -> Result<(PathBuf, String, String, TextureLayers), AppError> {
    let (target, layers) = match request.body() {
        InvokeBody::Raw(bytes) => decode_save(bytes)?,
        // Quando o WebView nao aceita corpo binario, o Tauri envia uma lista de numeros.
        InvokeBody::Json(value) => decode_save(&serde_json::from_value::<Vec<u8>>(value.clone())?)?,
    };
    Ok((project_dir(app, &target.project_id)?, target.category, target.name, layers))
}

/// Redimensiona a tela de uma textura (16 a 1024 em cada eixo).
#[tauri::command(async)]
pub fn resize_texture(
    app: AppHandle,
    project_id: String,
    category: String,
    name: String,
    width: u32,
    height: u32,
) -> Result<TextureSummary, AppError> {
    let dir = project_dir(&app, &project_id)?;
    let resized = TextureManager::resize(&dir, &category, &name, width, height)?;
    ProjectManager::touch(&dir);
    Ok(resized)
}

/// Renomeia uma textura e/ou muda a categoria dela.
#[tauri::command]
pub fn rename_texture(
    app: AppHandle,
    project_id: String,
    category: String,
    name: String,
    new_category: String,
    new_name: String,
) -> Result<TextureSummary, AppError> {
    let dir = project_dir(&app, &project_id)?;
    let renamed = TextureManager::rename(&dir, &category, &name, &new_category, &new_name)?;
    ProjectManager::touch(&dir);
    Ok(renamed)
}

/// Envia uma textura para a Lixeira.
#[tauri::command(async)]
pub fn delete_texture(app: AppHandle, project_id: String, category: String, name: String) -> Result<(), AppError> {
    let dir = project_dir(&app, &project_id)?;
    TextureManager::delete(&dir, &category, &name)?;
    ProjectManager::touch(&dir);
    Ok(())
}

/// Importa uma imagem do disco como textura nova.
#[tauri::command(async)]
pub fn import_texture(
    app: AppHandle,
    project_id: String,
    category: String,
    source_path: String,
    name: String,
) -> Result<TextureSummary, AppError> {
    let dir = project_dir(&app, &project_id)?;
    let imported = TextureManager::import(&dir, &category, Path::new(&source_path), &name)?;
    ProjectManager::touch(&dir);
    Ok(imported)
}

/// Exporta o PNG final de uma textura para o caminho escolhido pelo usuario.
#[tauri::command(async)]
pub fn export_texture(
    app: AppHandle,
    project_id: String,
    category: String,
    name: String,
    destination_path: String,
) -> Result<(), AppError> {
    TextureManager::export(&project_dir(&app, &project_id)?, &category, &name, Path::new(&destination_path))
}
