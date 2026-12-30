import type { PixelClip } from "./PixelCanvas";

export interface PixelDiff {
  x: number;
  y: number;
  before: PixelClip;
  after: PixelClip;
}

/** Recorta um retangulo de um array RGBA de largura `sourceWidth`. */
export function cropPixels(
  source: Uint8ClampedArray,
  sourceWidth: number,
  x: number,
  y: number,
  width: number,
  height: number,
): PixelClip {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++) {
    const start = ((y + row) * sourceWidth + x) * 4;
    data.set(source.subarray(start, start + width * 4), row * width * 4);
  }
  return { width, height, data };
}

/** Dois pixels totalmente transparentes contam como iguais, qualquer que seja o RGB. */
function pixelChanged(a: Uint8ClampedArray, b: Uint8ClampedArray, i: number): boolean {
  if (a[i + 3] === 0 && b[i + 3] === 0) return false;
  return a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3];
}

/** Menor retangulo que mudou entre dois estados, ou null se nada mudou. */
export function diffPixels(before: Uint8ClampedArray, after: Uint8ClampedArray, width: number): PixelDiff | null {
  let left = width;
  let right = -1;
  let top = -1;
  let bottom = -1;

  for (let i = 0; i < before.length; i += 4) {
    if (!pixelChanged(before, after, i)) continue;
    const x = (i / 4) % width;
    const y = Math.floor(i / 4 / width);
    if (top === -1) top = y;
    bottom = y;
    if (x < left) left = x;
    if (x > right) right = x;
  }
  if (top === -1) return null;

  const size = [left, top, right - left + 1, bottom - top + 1] as const;
  return {
    x: left,
    y: top,
    before: cropPixels(before, width, ...size),
    after: cropPixels(after, width, ...size),
  };
}
