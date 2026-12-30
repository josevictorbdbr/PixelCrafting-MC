use std::collections::{BTreeMap, HashMap};
use std::sync::OnceLock;

use serde::{Deserialize, Serialize};

use super::super::error::AppError;

/// Gerado por scripts/update-texture-catalog.mjs.
const CATALOG_JSON: &str = include_str!("../../../resources/minecraft-textures.json");

/// Tamanho de um bloco ou item do jogo.
pub const DEFAULT_TEXTURE_SIZE: u32 = 16;

/// Uma versao do Minecraft, ou um grupo delas com o mesmo formato de pacote.
#[derive(Debug, Deserialize, Serialize)]
pub struct McVersion {
    /// Gravado no project.json.
    pub id: String,
    pub label: String,
    /// Formato de resource pack: https://minecraft.wiki/w/Pack_format
    pub format: u32,
    #[serde(skip)]
    pub(super) index: usize,
}

/// Versoes (indices, inclusive) em que a textura existe com este tamanho.
#[derive(Debug, Deserialize)]
struct TextureRange {
    first: usize,
    last: usize,
    width: u32,
    height: u32,
}

#[derive(Debug, Deserialize)]
struct Catalog {
    versions: Vec<McVersion>,
    textures: BTreeMap<String, Vec<TextureRange>>,
    /// Caminho antigo -> caminho novo da mesma textura.
    renames: HashMap<String, String>,
}

fn catalog() -> &'static Catalog {
    static CATALOG: OnceLock<Catalog> = OnceLock::new();
    CATALOG.get_or_init(|| {
        let mut catalog: Catalog = serde_json::from_str(CATALOG_JSON).expect("catalogo de texturas invalido");
        for (index, version) in catalog.versions.iter_mut().enumerate() {
            version.index = index;
        }
        catalog
    })
}

impl McVersion {
    /// Todas as versoes, da mais antiga para a mais nova.
    pub fn all() -> &'static [McVersion] {
        &catalog().versions
    }

    pub fn latest() -> &'static McVersion {
        Self::all().last().expect("catalogo sem versoes")
    }

    pub fn from_id(id: &str) -> Result<&'static McVersion, AppError> {
        Self::all()
            .iter()
            .find(|version| version.id == id)
            .ok_or_else(|| AppError::InvalidMcVersion { id: id.to_string() })
    }

    pub fn is_latest(&self) -> bool {
        self.index + 1 == Self::all().len()
    }
}

/// Se o caminho existe em alguma versao do jogo.
pub(super) fn is_known(path: &str) -> bool {
    catalog().textures.contains_key(path)
}

/// Largura e altura da textura nessa versao, ou `None` se ela nao existir la.
pub(super) fn size_in(path: &str, version: &McVersion) -> Option<(u32, u32)> {
    let ranges = catalog().textures.get(path)?;
    ranges.iter().find(|range| (range.first..=range.last).contains(&version.index)).map(|r| (r.width, r.height))
}

/// Caminhos do jogo nessa versao, em ordem alfabetica, com o tamanho.
pub(super) fn paths_in(version: &McVersion) -> impl Iterator<Item = (&'static str, (u32, u32))> + '_ {
    catalog().textures.keys().filter_map(|path| Some((path.as_str(), size_in(path, version)?)))
}

/// Caminho que a mesma textura tem em outra versao, seguindo as mudancas de nome.
pub(super) fn equivalent_in(path: &str, version: &McVersion) -> Option<&'static str> {
    let renames = &catalog().renames;
    let mut seen = vec![path];
    let mut next = 0;
    while next < seen.len() {
        let current = seen[next];
        next += 1;
        for (old, new) in renames {
            let other = if old == current {
                new
            } else if new == current {
                old
            } else {
                continue;
            };
            if size_in(other, version).is_some() {
                return Some(other);
            }
            if !seen.contains(&other.as_str()) {
                seen.push(other);
            }
        }
    }
    None
}
