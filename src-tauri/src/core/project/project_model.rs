use serde::{Deserialize, Serialize};

use super::super::error::AppError;
use super::super::minecraft::{McVersion, DEFAULT_TEXTURE_SIZE};

/// Categorias padrao criadas dentro de textures.
/// Lista fixa nesta etapa; categorias personalizadas ficam para uma etapa futura.
pub const DEFAULT_CATEGORIES: [&str; 7] = [
    "blocks",
    "items",
    "armor",
    "gui",
    "entities",
    "particles",
    "misc",
];

/// Limite de projetos na lista da tela inicial.
pub const MAX_PROJECTS: usize = 15;

/// Resolucoes base aceitas: o tamanho de um bloco comum em pixels.
pub const PACK_RESOLUTIONS: [u32; 4] = [16, 32, 64, 128];

fn default_mc_version() -> String {
    McVersion::latest().id.clone()
}

fn default_resolution() -> u32 {
    DEFAULT_TEXTURE_SIZE
}

/// O que o usuario escolhe ao criar ou editar um projeto, alem do nome.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectDetails {
    pub description: String,
    pub mc_version: String,
    pub resolution: u32,
}

impl ProjectDetails {
    pub fn validate(&self) -> Result<(), AppError> {
        McVersion::from_id(&self.mc_version)?;
        if !PACK_RESOLUTIONS.contains(&self.resolution) {
            return Err(AppError::InvalidPackResolution { resolution: self.resolution });
        }
        Ok(())
    }
}

/// Conteudo completo do arquivo project.json de um projeto.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectManifest {
    pub id: String,
    pub name: String,
    /// Descricao livre do projeto, editavel depois da criacao.
    /// `#[serde(default)]` evita quebrar a leitura de project.json
    /// gravados antes deste campo existir.
    #[serde(default)]
    pub description: String,
    /// Versao do Minecraft (id de `McVersion`). Projetos de antes deste campo
    /// usam a mais nova, como a exportacao ja fazia.
    #[serde(rename = "mcVersion", default = "default_mc_version")]
    pub mc_version: String,
    /// Tamanho de um bloco comum em pixels.
    #[serde(default = "default_resolution")]
    pub resolution: u32,
    pub version: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
    #[serde(rename = "pixelCraftVersion")]
    pub pixel_craft_version: String,
}

impl ProjectManifest {
    /// Cria o manifest de um projeto novo, com timestamps atuais em ISO 8601.
    pub fn new(name: String, details: ProjectDetails) -> Self {
        let now = chrono::Utc::now().to_rfc3339();
        Self {
            id: super::uuid_gen::generate_id(),
            name,
            description: details.description,
            mc_version: details.mc_version,
            resolution: details.resolution,
            version: "1.0.0".to_string(),
            created_at: now.clone(),
            updated_at: now,
            pixel_craft_version: env!("CARGO_PKG_VERSION").to_string(),
        }
    }
}

/// Dados minimos exibidos na lista de projetos da HomeScreen.
/// O `id` viaja com o dado mas nunca e mostrado ao usuario (permanece interno).
#[derive(Debug, Clone, Serialize)]
pub struct ProjectSummary {
    pub id: String,
    pub name: String,
    #[serde(rename = "mcVersion")]
    pub mc_version: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

impl From<&ProjectManifest> for ProjectSummary {
    fn from(manifest: &ProjectManifest) -> Self {
        Self {
            id: manifest.id.clone(),
            name: manifest.name.clone(),
            mc_version: manifest.mc_version.clone(),
            updated_at: manifest.updated_at.clone(),
        }
    }
}
