import type { TextureData } from "../editor/PixelEditorEngine";
import type { LayerData } from "../editor/layers/Layer";

/**
 * Formato binario das camadas: `[tamanho do cabecalho: u32 LE][cabecalho JSON]
 * [pixels RGBA de cada camada]`. Espelha core/texture/layer_codec.rs.
 */
const LENGTH_BYTES = 4;

export interface SaveTarget {
  projectId: string;
  category: string;
  name: string;
}

export function encodeLayers(target: SaveTarget, texture: TextureData): Uint8Array {
  const layers = texture.layers.map(({ id, name, visible, opacity }) => ({ id, name, visible, opacity }));
  const header = new TextEncoder().encode(JSON.stringify({ ...texture, target, layers }));
  const pixelBytes = texture.layers.reduce((total, layer) => total + layer.pixels.length, 0);

  const out = new Uint8Array(LENGTH_BYTES + header.length + pixelBytes);
  new DataView(out.buffer).setUint32(0, header.length, true);
  out.set(header, LENGTH_BYTES);
  let offset = LENGTH_BYTES + header.length;
  for (const layer of texture.layers) {
    out.set(layer.pixels, offset);
    offset += layer.pixels.length;
  }
  return out;
}

export function decodeLayers(bytes: Uint8Array): TextureData {
  const headerLength = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const pixelsStart = LENGTH_BYTES + headerLength;
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(LENGTH_BYTES, pixelsStart))) as TextureData;
  const layerBytes = header.width * header.height * 4;

  const layers = header.layers.map((meta, index): LayerData => {
    const start = pixelsStart + index * layerBytes;
    return { ...meta, pixels: new Uint8ClampedArray(bytes.slice(start, start + layerBytes)) };
  });
  return { ...header, layers };
}
