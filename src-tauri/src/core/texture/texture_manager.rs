use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

use crate::core::project::DEFAULT_CATEGORIES;
use crate::core::validation;

use super::super::error::AppError;
use super::super::fs_utils::move_to_trash;
use super::super::minecraft::{self, McVersion};
use super::composite::composite_pixels;
use super::filesystem;
use super::texture_model::{
    LayerData, LayerManifest, LayerMeta, TextureLayers, TextureList,
    TextureOption, TextureSummary, MAX_LAYERS, MAX_RESOLUTION, MIN_RESOLUTION,
};

fn check_size(min: u32, width: u32, height: u32) -> Result<(), AppError> {
    let allowed = min..=MAX_RESOLUTION;
    if allowed.contains(&width) && allowed.contains(&height) {
        return Ok(());
    }
    Err(AppError::InvalidResolution { min, max: MAX_RESOLUTION, width, height })
}

/// Ponto unico de acesso a texturas em disco. Recebe sempre a pasta do
/// projeto ja resolvida - fica livre do Tauri e testavel isoladamente.
pub struct TextureManager;

impl TextureManager {
    /// Lista as texturas de todas as categorias. PNGs soltos viram texturas
    /// no caminho; os que nao puderem sao devolvidos em `skipped_files` e
    /// ficam no disco como estavam.
    pub fn list(project_dir: &Path) -> Result<TextureList, AppError> {
        let mut textures = Vec::new();
        let mut skipped_files = Vec::new();

        for category in DEFAULT_CATEGORIES {
            let dir = filesystem::category_dir(project_dir, category);
            for path in filesystem::list_loose_pngs(&dir)? {
                if let Err(err) = Self::adopt_loose_png(&dir, &path) {
                    log::warn!("PNG solto ignorado ({path:?}): {err}");
                    let file = path.file_name().unwrap_or_default().to_string_lossy();
                    skipped_files.push(format!("{category}/{file}"));
                }
            }
            for name in filesystem::list_texture_names(&dir)? {
                textures.push(Self::summary(&dir, category, &name));
            }
        }
        Ok(TextureList { textures, skipped_files })
    }

    /// Cria uma textura nova (transparente) com uma unica camada "Base".
    pub fn create(
        project_dir: &Path,
        category: &str,
        name: &str,
        width: u32,
        height: u32,
    ) -> Result<TextureSummary, AppError> {
        check_size(1, width, height)?;
        let dir = Self::dir_for_new_texture(project_dir, category, name)?;
        let pixels = filesystem::blank_pixels(width, height);
        Self::write_texture(&filesystem::texture_dir(&dir, name), &Self::single_layer(width, height, pixels))?;
        Ok(Self::summary(&dir, category, name))
    }

    /// Nomes de textura do jogo que podem ser usados em uma categoria.
    pub fn list_options(
        project_dir: &Path,
        category: &str,
        version: &McVersion,
    ) -> Result<Vec<TextureOption>, AppError> {
        let used: HashSet<String> =
            filesystem::list_texture_names(&Self::checked_category_dir(project_dir, category)?)?.into_iter().collect();
        Ok(minecraft::list_textures(category, version)
            .into_iter()
            .map(|(name, (width, height))| TextureOption { exists: used.contains(&name), name, width, height })
            .collect())
    }

    /// Importa uma imagem como textura nova de camada unica.
    pub fn import(project_dir: &Path, category: &str, source: &Path, name: &str) -> Result<TextureSummary, AppError> {
        let dir = Self::dir_for_new_texture(project_dir, category, name)?;
        let (width, height, pixels) = filesystem::read_image_as_pixels(source)?;
        Self::write_texture(&filesystem::texture_dir(&dir, name), &Self::single_layer(width, height, pixels))?;
        Ok(Self::summary(&dir, category, name))
    }

    /// Le todas as camadas (com pixels) de uma textura.
    pub fn load_layers(project_dir: &Path, category: &str, name: &str) -> Result<TextureLayers, AppError> {
        Self::read_texture(&Self::existing_texture_dir(project_dir, category, name)?)
    }

    /// Grava o estado completo das camadas enviado pelo Editor.
    pub fn save_layers(project_dir: &Path, category: &str, name: &str, texture: &TextureLayers) -> Result<(), AppError> {
        Self::write_texture(&Self::existing_texture_dir(project_dir, category, name)?, texture)
    }

    /// "Salvar como": grava as camadas do Editor em uma textura nova.
    pub fn save_layers_as(
        project_dir: &Path,
        category: &str,
        name: &str,
        texture: &TextureLayers,
    ) -> Result<TextureSummary, AppError> {
        let dir = Self::dir_for_new_texture(project_dir, category, name)?;
        Self::write_texture(&filesystem::texture_dir(&dir, name), texture)?;
        Ok(Self::summary(&dir, category, name))
    }

    /// Redimensiona a tela de uma textura, em todas as camadas.
    pub fn resize(
        project_dir: &Path,
        category: &str,
        name: &str,
        width: u32,
        height: u32,
    ) -> Result<TextureSummary, AppError> {
        check_size(MIN_RESOLUTION, width, height)?;

        let texture_dir = Self::existing_texture_dir(project_dir, category, name)?;
        let mut texture = Self::read_texture(&texture_dir)?;
        for layer in &mut texture.layers {
            let pixels = std::mem::take(&mut layer.pixels);
            let image = image::RgbaImage::from_raw(texture.width, texture.height, pixels)
                .ok_or(AppError::ImageBuildFailed)?;
            layer.pixels = filesystem::fit_canvas(image, width, height).into_raw();
        }
        texture.width = width;
        texture.height = height;
        Self::write_texture(&texture_dir, &texture)?;
        Ok(Self::summary(&filesystem::category_dir(project_dir, category), category, name))
    }

    /// Renomeia uma textura e/ou muda a categoria dela.
    pub fn rename(
        project_dir: &Path,
        category: &str,
        name: &str,
        new_category: &str,
        new_name: &str,
    ) -> Result<TextureSummary, AppError> {
        let source = Self::existing_texture_dir(project_dir, category, name)?;
        let target_dir = Self::checked_category_dir(project_dir, new_category)?;
        let same_category = category == new_category;
        if !(same_category && name == new_name) {
            let existing: Vec<String> = Self::lowercase_names(&target_dir)?
                .into_iter()
                .filter(|other| !(same_category && *other == name.to_lowercase()))
                .collect();
            validation::validate_texture_name(new_name, &existing)?;
            fs::create_dir_all(&target_dir)?;
            fs::rename(source, filesystem::texture_dir(&target_dir, new_name))?;
        }
        Ok(Self::summary(&target_dir, new_category, new_name))
    }

    /// Envia uma textura para a Lixeira.
    pub fn delete(project_dir: &Path, category: &str, name: &str) -> Result<(), AppError> {
        move_to_trash(&Self::existing_texture_dir(project_dir, category, name)?)
    }

    /// Copia o PNG final de uma textura para fora do projeto.
    pub fn export(project_dir: &Path, category: &str, name: &str, destination: &Path) -> Result<(), AppError> {
        fs::write(destination, Self::composite_png(project_dir, category, name)?)?;
        Ok(())
    }

    /// Bytes do PNG composto. Se o arquivo nao existir, e refeito a partir
    /// das camadas.
    pub fn composite_png(project_dir: &Path, category: &str, name: &str) -> Result<Vec<u8>, AppError> {
        let texture_dir = Self::existing_texture_dir(project_dir, category, name)?;
        let path = filesystem::composite_path(&texture_dir);
        if !path.exists() {
            Self::write_composite(&texture_dir, &Self::read_texture(&texture_dir)?)?;
        }
        Ok(fs::read(path)?)
    }

    /// Tamanho em bytes de um arquivo no disco - usado antes de importar.
    pub fn file_size_bytes(path: &str) -> Result<u64, AppError> {
        Ok(fs::metadata(path)?.len())
    }

    fn summary(category_dir: &Path, category: &str, name: &str) -> TextureSummary {
        let texture_dir = filesystem::texture_dir(category_dir, name);
        TextureSummary {
            name: name.to_string(),
            category: category.to_string(),
            path: filesystem::composite_path(&texture_dir).to_string_lossy().to_string(),
            version: filesystem::composite_version(&texture_dir),
        }
    }

    fn checked_category_dir(project_dir: &Path, category: &str) -> Result<PathBuf, AppError> {
        if !DEFAULT_CATEGORIES.contains(&category) {
            return Err(AppError::InvalidCategory { category: category.to_string() });
        }
        Ok(filesystem::category_dir(project_dir, category))
    }

    /// Localiza uma textura existente. A comparacao com a listagem garante
    /// que o nome nunca vira um caminho para fora da categoria.
    fn existing_texture_dir(project_dir: &Path, category: &str, name: &str) -> Result<PathBuf, AppError> {
        let dir = Self::checked_category_dir(project_dir, category)?;
        if !filesystem::list_texture_names(&dir)?.iter().any(|existing| existing == name) {
            return Err(AppError::TextureNotFound { name: name.to_string(), category: category.to_string() });
        }
        Ok(filesystem::texture_dir(&dir, name))
    }

    /// Valida categoria e nome de uma textura nova e devolve a pasta da categoria.
    fn dir_for_new_texture(project_dir: &Path, category: &str, name: &str) -> Result<PathBuf, AppError> {
        let dir = Self::checked_category_dir(project_dir, category)?;
        validation::validate_texture_name(name, &Self::lowercase_names(&dir)?)?;
        Ok(dir)
    }

    fn lowercase_names(category_dir: &Path) -> Result<Vec<String>, AppError> {
        let names = filesystem::list_texture_names(category_dir)?;
        Ok(names.iter().map(|name| name.to_lowercase()).collect())
    }

    /// Transforma um PNG solto em textura e apaga o arquivo original.
    fn adopt_loose_png(category_dir: &Path, path: &Path) -> Result<(), AppError> {
        let name = path.file_stem().and_then(|stem| stem.to_str()).ok_or(AppError::InvalidFileName)?;
        let texture_dir = filesystem::texture_dir(category_dir, name);
        if texture_dir.exists() {
            return Err(AppError::AlreadyExists {
                entity: super::super::error::EntityKind::Texture,
                name: name.to_string(),
            });
        }
        let (width, height, pixels) = filesystem::read_image_as_pixels(path)?;
        Self::write_texture(&texture_dir, &Self::single_layer(width, height, pixels))?;
        fs::remove_file(path)?;
        Ok(())
    }

    fn single_layer(width: u32, height: u32, pixels: Vec<u8>) -> TextureLayers {
        let id = uuid::Uuid::new_v4().to_string();
        TextureLayers {
            width,
            height,
            active_layer_id: id.clone(),
            layers: vec![LayerData {
                meta: LayerMeta { id, name: "Base".to_string(), visible: true, opacity: 100 },
                pixels,
            }],
        }
    }

    fn read_texture(texture_dir: &Path) -> Result<TextureLayers, AppError> {
        let manifest = filesystem::read_manifest(texture_dir)?;
        let layers = manifest
            .layers
            .into_iter()
            .map(|meta| {
                let pixels = filesystem::read_layer_pixels(texture_dir, &meta.id, manifest.width, manifest.height)?;
                Ok(LayerData { meta, pixels })
            })
            .collect::<Result<Vec<_>, AppError>>()?;

        Ok(TextureLayers {
            width: manifest.width,
            height: manifest.height,
            active_layer_id: manifest.active_layer_id,
            layers,
        })
    }

    /// Grava uma textura inteira. A ordem importa: o manifesto so e trocado
    /// depois que todas as camadas dele estao no disco, e as camadas antigas
    /// so sao apagadas depois do manifesto novo.
    fn write_texture(texture_dir: &Path, texture: &TextureLayers) -> Result<(), AppError> {
        if texture.layers.is_empty() {
            return Err(AppError::EmptyLayerList);
        }
        if texture.layers.len() > MAX_LAYERS {
            return Err(AppError::LayerLimitReached { max: MAX_LAYERS });
        }
        if texture.layers.iter().any(|layer| uuid::Uuid::parse_str(&layer.meta.id).is_err()) {
            return Err(AppError::InvalidUuid);
        }

        fs::create_dir_all(filesystem::layers_folder(texture_dir))?;
        for layer in &texture.layers {
            filesystem::write_layer_png(texture_dir, &layer.meta.id, texture.width, texture.height, &layer.pixels)?;
        }
        filesystem::write_manifest(
            texture_dir,
            &LayerManifest {
                width: texture.width,
                height: texture.height,
                active_layer_id: texture.active_layer_id.clone(),
                layers: texture.layers.iter().map(|layer| layer.meta.clone()).collect(),
            },
        )?;
        Self::write_composite(texture_dir, texture)?;

        let layer_ids: Vec<&str> = texture.layers.iter().map(|layer| layer.meta.id.as_str()).collect();
        if let Err(err) = filesystem::remove_orphan_layers(texture_dir, &layer_ids) {
            log::warn!("Falha ao limpar camadas antigas ({texture_dir:?}): {err}");
        }
        Ok(())
    }

    fn write_composite(texture_dir: &Path, texture: &TextureLayers) -> Result<(), AppError> {
        let pixels = composite_pixels(texture.width, texture.height, &texture.layers);
        filesystem::write_composite_png(texture_dir, texture.width, texture.height, &pixels)
    }
}

#[cfg(test)]
#[path = "texture_manager_tests.rs"]
mod tests;
