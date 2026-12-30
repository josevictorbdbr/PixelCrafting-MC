use std::fs;
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use image::{Rgba, RgbaImage};

use super::super::error::AppError;
use super::super::fs_utils::{write_bytes_atomic, write_json_atomic};
use super::texture_model::{LayerManifest, MAX_RESOLUTION};

const PNG_EXTENSION: &str = "png";
const MANIFEST_FILE: &str = "layers.json";
const LAYERS_SUBFOLDER: &str = "layers";
/// Nao e aceito em nomes do Minecraft, entao nunca se confunde com o nome.
const SUBFOLDER_MARK: &str = "+";
const COMPOSITE_FILE: &str = "composite.png";

/// Pasta de uma categoria dentro de um projeto (ex: <projeto>/textures/blocks).
pub fn category_dir(project_dir: &Path, category: &str) -> PathBuf {
    project_dir.join("textures").join(category)
}

/// Pasta de uma textura especifica (ex: .../blocks/pedra/). As subpastas do
/// Minecraft (`bat/bat`) viram `bat+bat` no disco: assim uma textura nunca
/// fica dentro da pasta de outra.
pub fn texture_dir(category_dir: &Path, name: &str) -> PathBuf {
    category_dir.join(name.replace('/', SUBFOLDER_MARK))
}

pub fn manifest_path(texture_dir: &Path) -> PathBuf {
    texture_dir.join(MANIFEST_FILE)
}

pub fn layers_folder(texture_dir: &Path) -> PathBuf {
    texture_dir.join(LAYERS_SUBFOLDER)
}

pub fn layer_png_path(texture_dir: &Path, layer_id: &str) -> PathBuf {
    layers_folder(texture_dir).join(format!("{layer_id}.{PNG_EXTENSION}"))
}

pub fn composite_path(texture_dir: &Path) -> PathBuf {
    texture_dir.join(COMPOSITE_FILE)
}

/// Milissegundos da ultima gravacao do composto (0 se nao existir).
pub fn composite_version(texture_dir: &Path) -> u64 {
    fs::metadata(composite_path(texture_dir))
        .and_then(|meta| meta.modified())
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map_or(0, |elapsed| elapsed.as_millis() as u64)
}

/// Nomes das texturas (pastas com manifesto) de uma categoria, em ordem.
pub fn list_texture_names(category_dir: &Path) -> Result<Vec<String>, AppError> {
    if !category_dir.exists() {
        return Ok(Vec::new());
    }
    let mut names = Vec::new();
    for entry in fs::read_dir(category_dir)? {
        let entry = entry?;
        if entry.file_type()?.is_dir() && manifest_path(&entry.path()).exists() {
            if let Some(name) = entry.file_name().to_str() {
                names.push(name.replace(SUBFOLDER_MARK, "/"));
            }
        }
    }
    names.sort();
    Ok(names)
}

/// PNGs soltos na pasta da categoria: texturas do formato antigo, ou
/// arquivos que o usuario copiou para la.
pub fn list_loose_pngs(category_dir: &Path) -> Result<Vec<PathBuf>, AppError> {
    if !category_dir.exists() {
        return Ok(Vec::new());
    }
    let mut paths = Vec::new();
    for entry in fs::read_dir(category_dir)? {
        let entry = entry?;
        let path = entry.path();
        let is_png = path
            .extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case(PNG_EXTENSION));
        if is_png && entry.file_type()?.is_file() {
            paths.push(path);
        }
    }
    paths.sort();
    Ok(paths)
}

pub fn read_manifest(texture_dir: &Path) -> Result<LayerManifest, AppError> {
    let raw = fs::read_to_string(manifest_path(texture_dir))?;
    Ok(serde_json::from_str(&raw)?)
}

pub fn write_manifest(texture_dir: &Path, manifest: &LayerManifest) -> Result<(), AppError> {
    write_json_atomic(&manifest_path(texture_dir), manifest)
}

/// Le os pixels de uma camada no tamanho do manifesto. Se o PNG tiver outro
/// tamanho (redimensionamento interrompido), recorta ou completa com
/// transparente em vez de impedir a textura de abrir.
pub fn read_layer_pixels(texture_dir: &Path, layer_id: &str, width: u32, height: u32) -> Result<Vec<u8>, AppError> {
    let image = image::open(layer_png_path(texture_dir, layer_id))?.to_rgba8();
    Ok(fit_canvas(image, width, height).into_raw())
}

pub fn write_layer_png(texture_dir: &Path, layer_id: &str, width: u32, height: u32, pixels: &[u8]) -> Result<(), AppError> {
    write_rgba_png(&layer_png_path(texture_dir, layer_id), width, height, pixels)
}

pub fn write_composite_png(texture_dir: &Path, width: u32, height: u32, pixels: &[u8]) -> Result<(), AppError> {
    write_rgba_png(&composite_path(texture_dir), width, height, pixels)
}

/// Apaga da pasta `layers` os PNGs que nao pertencem mais a textura.
pub fn remove_orphan_layers(texture_dir: &Path, layer_ids: &[&str]) -> Result<(), AppError> {
    for entry in fs::read_dir(layers_folder(texture_dir))? {
        let path = entry?.path();
        let is_png = path.extension().and_then(|ext| ext.to_str()) == Some(PNG_EXTENSION);
        let stem = path.file_stem().and_then(|stem| stem.to_str()).unwrap_or_default();
        if is_png && uuid::Uuid::parse_str(stem).is_ok() && !layer_ids.contains(&stem) {
            fs::remove_file(&path)?;
        }
    }
    Ok(())
}

/// Pixels transparentes para uma textura/camada nova.
pub fn blank_pixels(width: u32, height: u32) -> Vec<u8> {
    RgbaImage::new(width, height).into_raw()
}

/// Decodifica uma imagem em pixels RGBA. Le as dimensoes antes, para recusar
/// uma imagem grande demais sem carrega-la inteira na memoria.
pub fn read_image_as_pixels(source: &Path) -> Result<(u32, u32, Vec<u8>), AppError> {
    let (width, height) = image::image_dimensions(source)?;
    if width > MAX_RESOLUTION || height > MAX_RESOLUTION {
        return Err(AppError::InvalidResolution { min: 1, max: MAX_RESOLUTION, width, height });
    }
    Ok((width, height, image::open(source)?.to_rgba8().into_raw()))
}

/// Muda o tamanho da tela mantendo os pixels ancorados no canto superior
/// esquerdo: area nova fica transparente, area removida e recortada.
pub fn fit_canvas(image: RgbaImage, width: u32, height: u32) -> RgbaImage {
    if image.dimensions() == (width, height) {
        return image;
    }
    let mut fitted = RgbaImage::from_pixel(width, height, Rgba([0, 0, 0, 0]));
    for y in 0..image.height().min(height) {
        for x in 0..image.width().min(width) {
            fitted.put_pixel(x, y, *image.get_pixel(x, y));
        }
    }
    fitted
}

fn write_rgba_png(path: &Path, width: u32, height: u32, pixels: &[u8]) -> Result<(), AppError> {
    let expected = (width as usize) * (height as usize) * 4;
    if pixels.len() != expected {
        return Err(AppError::PixelDataSizeMismatch { expected, received: pixels.len() });
    }
    let image = RgbaImage::from_raw(width, height, pixels.to_vec()).ok_or(AppError::ImageBuildFailed)?;
    let mut buffer = Cursor::new(Vec::new());
    image.write_to(&mut buffer, image::ImageFormat::Png)?;
    write_bytes_atomic(path, buffer.get_ref())
}
