import type { Layer } from "./Layer";

/**
 * Junta as camadas visiveis em uma imagem. `layers[0]` e o topo. Mesmo
 * calculo de src-tauri/src/core/texture/composite.rs.
 */
export function compositeLayers(layers: Layer[], width: number, height: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(width * height * 4);
  const outPixels = new Uint32Array(out.buffer);

  for (let index = layers.length - 1; index >= 0; index--) {
    const layer = layers[index];
    if (!layer.visible || layer.opacity === 0) continue;
    const src = layer.canvas.pixels;
    const srcPixels = new Uint32Array(src.buffer, src.byteOffset, width * height);
    const factor = layer.opacity / 100;

    for (let i = 0; i < src.length; i += 4) {
      const srcAlpha = (src[i + 3] / 255) * factor;
      if (srcAlpha <= 0) continue;
      if (srcAlpha >= 1) {
        outPixels[i / 4] = srcPixels[i / 4];
        continue;
      }
      const outAlpha = (out[i + 3] / 255) * (1 - srcAlpha);
      const alpha = srcAlpha + outAlpha;
      out[i] = (src[i] * srcAlpha + out[i] * outAlpha) / alpha;
      out[i + 1] = (src[i + 1] * srcAlpha + out[i + 1] * outAlpha) / alpha;
      out[i + 2] = (src[i + 2] * srcAlpha + out[i + 2] * outAlpha) / alpha;
      out[i + 3] = alpha * 255;
    }
  }
  return out;
}
