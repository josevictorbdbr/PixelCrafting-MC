use serde::{Deserialize, Serialize};

use super::super::error::AppError;
use super::texture_model::{LayerData, LayerMeta, TextureLayers};

/// Cabecalho JSON do formato binario trocado com o frontend:
/// `[tamanho do cabecalho: u32 LE][cabecalho JSON][pixels RGBA de cada camada]`.
/// Espelha `src/services/layerCodec.ts`.
///
/// `target` so existe nos saves; `load` devolve o cabecalho sem ele.
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Header {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    target: Option<SaveTarget>,
    width: u32,
    height: u32,
    active_layer_id: String,
    layers: Vec<LayerMeta>,
}

/// Textura de destino de um save.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveTarget {
    pub project_id: String,
    pub category: String,
    pub name: String,
}

pub fn encode(texture: &TextureLayers) -> Result<Vec<u8>, AppError> {
    let header = serde_json::to_vec(&Header {
        target: None,
        width: texture.width,
        height: texture.height,
        active_layer_id: texture.active_layer_id.clone(),
        layers: texture.layers.iter().map(|layer| layer.meta.clone()).collect(),
    })?;

    let pixels_len: usize = texture.layers.iter().map(|layer| layer.pixels.len()).sum();
    let mut out = Vec::with_capacity(4 + header.len() + pixels_len);
    out.extend_from_slice(&(header.len() as u32).to_le_bytes());
    out.extend_from_slice(&header);
    for layer in &texture.layers {
        out.extend_from_slice(&layer.pixels);
    }
    Ok(out)
}

pub fn decode_save(bytes: &[u8]) -> Result<(SaveTarget, TextureLayers), AppError> {
    let (len_bytes, rest) = bytes.split_first_chunk::<4>().ok_or(AppError::InvalidPayload)?;
    let header_len = u32::from_le_bytes(*len_bytes) as usize;
    if rest.len() < header_len {
        return Err(AppError::InvalidPayload);
    }
    let (header_bytes, pixels) = rest.split_at(header_len);
    let header: Header = serde_json::from_slice(header_bytes)?;
    let target = header.target.ok_or(AppError::InvalidPayload)?;

    let layer_len = (header.width as usize)
        .checked_mul(header.height as usize)
        .and_then(|count| count.checked_mul(4))
        .filter(|len| *len > 0)
        .ok_or(AppError::InvalidPayload)?;
    let expected = layer_len.checked_mul(header.layers.len()).ok_or(AppError::InvalidPayload)?;
    if pixels.len() != expected {
        return Err(AppError::PixelDataSizeMismatch { expected, received: pixels.len() });
    }

    let layers = header
        .layers
        .into_iter()
        .zip(pixels.chunks_exact(layer_len))
        .map(|(meta, chunk)| LayerData { meta, pixels: chunk.to_vec() })
        .collect();

    Ok((
        target,
        TextureLayers {
            width: header.width,
            height: header.height,
            active_layer_id: header.active_layer_id,
            layers,
        },
    ))
}
