use serde::{Deserialize, Serialize};

/// Menor resolucao ao redimensionar. Criar aceita menos: o jogo tem texturas de 8x8.
pub const MIN_RESOLUTION: u32 = 16;
pub const MAX_RESOLUTION: u32 = 1024;

/// Teto de camadas por textura - mantem o HistoryManager (snapshot de
/// todas as camadas por acao) barato em memoria.
pub const MAX_LAYERS: usize = 6;

/// Um nome de textura do jogo e o tamanho dela la, para o usuario escolher ao criar.
#[derive(Debug, Clone, Serialize)]
pub struct TextureOption {
    pub name: String,
    pub width: u32,
    pub height: u32,
    /// O projeto ja tem uma textura com este nome.
    pub exists: bool,
}

/// Uma textura e identificada pelo par (categoria, nome) - a propria
/// pasta em disco e a fonte da verdade, sem indice separado.
#[derive(Debug, Clone, Serialize)]
pub struct TextureSummary {
    pub name: String,
    pub category: String,
    /// Caminho do PNG composto (miniatura/preview) - nunca de uma camada
    /// especifica. O frontend usa isso com convertFileSrc() pra exibir.
    pub path: String,
    /// Muda a cada gravacao do composto; o frontend usa para nao exibir uma
    /// miniatura antiga do cache.
    pub version: u64,
}

/// Resultado da listagem: `skipped_files` sao PNGs soltos que nao puderam
/// virar textura (corrompidos, ou com o nome de uma textura existente).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TextureList {
    pub textures: Vec<TextureSummary>,
    pub skipped_files: Vec<String>,
}

/// Metadados de uma camada, persistidos em `layers.json`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LayerMeta {
    pub id: String,
    pub name: String,
    pub visible: bool,
    /// 0-100.
    pub opacity: u8,
}

/// Conteudo de `layers.json`. A ORDEM do Vec e a ordem visual: indice 0
/// e a camada do topo (mais na frente). A composicao final (miniatura)
/// desenha do ultimo indice para o primeiro (de baixo para cima).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LayerManifest {
    pub width: u32,
    pub height: u32,
    pub active_layer_id: String,
    pub layers: Vec<LayerMeta>,
}

/// Uma camada com seus pixels RGBA crus.
#[derive(Debug, Clone)]
pub struct LayerData {
    pub meta: LayerMeta,
    pub pixels: Vec<u8>,
}

/// Estado completo de uma textura. Vai e volta do Editor em binario (ver
/// `layer_codec`), na mesma ordem do `LayerManifest`.
#[derive(Debug, Clone)]
pub struct TextureLayers {
    pub width: u32,
    pub height: u32,
    pub active_layer_id: String,
    pub layers: Vec<LayerData>,
}
