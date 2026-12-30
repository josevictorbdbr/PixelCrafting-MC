use std::collections::HashSet;
use std::fs;
use std::io::Write;
use std::path::Path;

use serde::Serialize;
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

use super::error::AppError;
use super::minecraft::{texture_path, McVersion, PathError};
use super::project::{ProjectManager, ProjectManifest};
use super::texture::{TextureManager, TextureSummary};
use super::validation::is_minecraft_path;

/// Icone usado quando o projeto nao tem um. O mesmo arquivo aparece na interface.
const DEFAULT_ICON: &[u8] = include_bytes!("../../../src/assets/default-project-icon.png");

/// Desde este formato o pack.mcmeta usa min_format/max_format.
const RANGE_FORMAT: u32 = 69;
const OPEN_FORMAT: u32 = 9999;

/// Monta o conteudo do pack.mcmeta. A versao mais nova fica com o maximo
/// aberto, para o pacote nao aparecer como incompativel a cada atualizacao
/// do jogo que o app ainda nao conhece.
fn build_pack_mcmeta(description: &str, version: &McVersion) -> serde_json::Value {
    let format = version.format;
    let pack = if format < RANGE_FORMAT {
        serde_json::json!({ "description": description, "pack_format": format })
    } else {
        let max = if version.is_latest() { OPEN_FORMAT } else { format };
        serde_json::json!({ "description": description, "min_format": format, "max_format": max })
    };
    serde_json::json!({ "pack": pack })
}

/// Textura que ficou de fora do pacote e o motivo (`misc`, `armor_name`,
/// `not_in_version`, `duplicate`, `invalid_name` ou `unreadable`), traduzido
/// no frontend.
#[derive(Debug, Serialize)]
pub struct SkippedTexture {
    pub name: String,
    pub category: String,
    pub reason: &'static str,
}

#[derive(Debug, Serialize)]
pub struct ExportReport {
    pub exported: usize,
    pub skipped: Vec<SkippedTexture>,
}

pub struct ExportManager;

impl ExportManager {
    /// Gera o .zip do resource pack: PNG de cada textura exportavel +
    /// pack.mcmeta + pack.png. Nao modifica o projeto. O
    /// arquivo de destino so e substituido se tudo der certo.
    pub fn export(
        root: &Path,
        project_id: &str,
        version: &McVersion,
        destination: &Path,
    ) -> Result<ExportReport, AppError> {
        let manifest = ProjectManager::open(root, project_id)?;
        let project_dir = ProjectManager::dir_by_id(root, project_id)?;
        let icon = ProjectManager::read_icon(root, project_id)?;

        let tmp_path = destination.with_extension("zip.tmp");
        let result = write_zip(&manifest, &project_dir, icon, version, &tmp_path)
            .and_then(|report| fs::rename(&tmp_path, destination).map(|()| report).map_err(AppError::from));
        if result.is_err() {
            let _ = fs::remove_file(&tmp_path);
        }
        result
    }
}

fn write_zip(
    manifest: &ProjectManifest,
    project_dir: &Path,
    icon: Option<Vec<u8>>,
    version: &McVersion,
    path: &Path,
) -> Result<ExportReport, AppError> {
    let mut zip = ZipWriter::new(fs::File::create(path)?);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    let mcmeta = build_pack_mcmeta(&manifest.description, version);
    zip.start_file("pack.mcmeta", options)?;
    zip.write_all(serde_json::to_string_pretty(&mcmeta)?.as_bytes())?;

    zip.start_file("pack.png", options)?;
    zip.write_all(icon.as_deref().unwrap_or(DEFAULT_ICON))?;

    let mut report = ExportReport { exported: 0, skipped: Vec::new() };
    let mut used_paths = HashSet::new();
    for texture in TextureManager::list(project_dir)?.textures {
        // `bat` e `bat/bat` podem ser a mesma textura do jogo: vale a primeira.
        let entry = texture_entry(project_dir, &texture, version).and_then(|(path, bytes)| {
            if used_paths.insert(path.clone()) { Ok((path, bytes)) } else { Err("duplicate") }
        });
        match entry {
            Ok((relative_path, bytes)) => {
                zip.start_file(format!("assets/minecraft/textures/{relative_path}.png"), options)?;
                zip.write_all(&bytes)?;
                report.exported += 1;
            }
            Err(reason) => report.skipped.push(SkippedTexture {
                name: texture.name,
                category: texture.category,
                reason,
            }),
        }
    }

    zip.finish()?;
    Ok(report)
}

/// Caminho no pacote e bytes de uma textura, ou o motivo de ela ficar fora.
fn texture_entry(
    project_dir: &Path,
    texture: &TextureSummary,
    version: &McVersion,
) -> Result<(String, Vec<u8>), &'static str> {
    let (name, category) = (texture.name.as_str(), texture.category.as_str());
    if !is_minecraft_path(name) {
        return Err("invalid_name");
    }
    let relative_path = texture_path(category, name, version).map_err(|err| match err {
        PathError::Misc => "misc",
        PathError::ArmorName => "armor_name",
        PathError::NotInVersion => "not_in_version",
    })?;
    let bytes = TextureManager::composite_png(project_dir, category, name).map_err(|err| {
        log::warn!("Textura fora do pacote ({category}/{name}): {err}");
        "unreadable"
    })?;
    Ok((relative_path, bytes))
}

#[cfg(test)]
mod tests {
    use std::io::Read;

    use super::super::project::ProjectDetails;
    use super::*;

    fn version(id: &str) -> &'static McVersion {
        McVersion::from_id(id).unwrap()
    }

    #[test]
    fn exports_valid_textures_and_reports_the_rest() {
        let root = tempfile::TempDir::new().unwrap();
        let details = ProjectDetails { description: "x".into(), mc_version: "26.4".into(), resolution: 16 };
        let project = ProjectManager::create(root.path(), "Pack", details, None).unwrap();
        let dir = ProjectManager::dir_by_id(root.path(), &project.id).unwrap();
        for (category, name) in [
            ("blocks", "ruby_block"),
            ("armor", "ruby_layer_1"),
            ("armor", "ruby_layer_2"),
            ("armor", "ruby_helmet"),
            ("entities", "bat"),
            ("entities", "bat/bat"),
            ("gui", "icons"),
            ("misc", "notes"),
        ] {
            TextureManager::create(&dir, category, name, 16, 16).unwrap();
        }
        fs::rename(dir.join("textures/blocks/ruby_block"), dir.join("textures/blocks/Ruby Block")).unwrap();
        TextureManager::create(&dir, "blocks", "tin_ore", 16, 16).unwrap();
        fs::remove_file(dir.join("textures/blocks/tin_ore/composite.png")).unwrap();

        let destination = root.path().join("out.zip");
        let report = ExportManager::export(root.path(), &project.id, version("26.4"), &destination).unwrap();

        let mut reasons: Vec<_> = report.skipped.iter().map(|s| (s.name.as_str(), s.reason)).collect();
        reasons.sort();
        let expected = [
            ("Ruby Block", "invalid_name"),
            ("bat/bat", "duplicate"),
            ("icons", "not_in_version"),
            ("notes", "misc"),
            ("ruby_helmet", "armor_name"),
        ];
        assert_eq!(reasons, expected);
        assert_eq!(report.exported, 4);

        let mut zip = zip::ZipArchive::new(fs::File::open(&destination).unwrap()).unwrap();
        for path in [
            "block/tin_ore",
            "entity/bat/bat",
            "entity/equipment/humanoid/ruby",
            "entity/equipment/humanoid_leggings/ruby",
        ] {
            zip.by_name(&format!("assets/minecraft/textures/{path}.png")).unwrap();
        }
        zip.by_name("pack.png").unwrap();
        let mut mcmeta = String::new();
        zip.by_name("pack.mcmeta").unwrap().read_to_string(&mut mcmeta).unwrap();
        let mcmeta: serde_json::Value = serde_json::from_str(&mcmeta).unwrap();
        assert_eq!(mcmeta["pack"]["min_format"], 104);
        assert_eq!(mcmeta["pack"]["max_format"], OPEN_FORMAT);
    }

    #[test]
    fn failed_export_keeps_the_previous_zip() {
        let root = tempfile::TempDir::new().unwrap();
        let destination = root.path().join("out.zip");
        fs::write(&destination, b"old").unwrap();
        let missing = uuid::Uuid::new_v4().to_string();
        assert!(ExportManager::export(root.path(), &missing, version("1.20"), &destination).is_err());
        assert_eq!(fs::read(&destination).unwrap(), b"old");
    }

    #[test]
    fn mcmeta_uses_the_fields_of_each_version() {
        let old = build_pack_mcmeta("x", version("1.20"));
        assert_eq!(old["pack"]["pack_format"], 15);
        let closed = build_pack_mcmeta("x", version("1.21.9"));
        assert_eq!((&closed["pack"]["min_format"], &closed["pack"]["max_format"]), (&69.into(), &69.into()));
    }
}
