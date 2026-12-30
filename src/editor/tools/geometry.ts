import { TRANSPARENT, type PixelCanvas, type PixelClip, type RGBA } from "../canvas/PixelCanvas";
import { cropPixels } from "../canvas/pixelDiff";
import type { SelectionRect } from "./Tool";

interface Size {
  width: number;
  height: number;
}

/** Retangulo entre dois pontos, em qualquer ordem. */
export function toRect(x0: number, y0: number, x1: number, y1: number): SelectionRect {
  return { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) };
}

/** Parte do retangulo dentro da textura, ou null se ele estiver todo fora. */
export function clampRect(rect: SelectionRect, { width, height }: Size): SelectionRect | null {
  const x0 = Math.max(0, rect.x0);
  const y0 = Math.max(0, rect.y0);
  const x1 = Math.min(width - 1, rect.x1);
  const y1 = Math.min(height - 1, rect.y1);
  return x0 > x1 || y0 > y1 ? null : { x0, y0, x1, y1 };
}

/** Selecao ativa, ou a textura inteira se nao houver nenhuma. */
export function regionOrWhole(canvas: Size, selection: SelectionRect | null): SelectionRect {
  const whole = { x0: 0, y0: 0, x1: canvas.width - 1, y1: canvas.height - 1 };
  return (selection && clampRect(selection, canvas)) ?? whole;
}

export function clipRect(clip: PixelClip, x: number, y: number): SelectionRect {
  return { x0: x, y0: y, x1: x + clip.width - 1, y1: y + clip.height - 1 };
}

export function copyRegion(canvas: PixelCanvas, { x0, y0, x1, y1 }: SelectionRect): PixelClip {
  return cropPixels(canvas.pixels, canvas.width, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}

export function clearRegion(canvas: PixelCanvas, rect: SelectionRect): void {
  fillRect(canvas, rect, TRANSPARENT);
}

/** Desenha um recorte sem apagar o que esta sob os pixels vazios dele. */
export function drawClip(canvas: PixelCanvas, clip: PixelClip, left: number, top: number): void {
  for (let y = 0; y < clip.height; y++) {
    for (let x = 0; x < clip.width; x++) {
      const i = (y * clip.width + x) * 4;
      const [r, g, b, a] = clip.data.subarray(i, i + 4);
      if (a > 0) canvas.setPixel(left + x, top + y, [r, g, b, a]);
    }
  }
}

/** Primeiro pixel do pincel em relacao ao cursor (em tamanho par, sobra para a direita/baixo). */
export function brushOffset(size: number): number {
  return -Math.floor((size - 1) / 2);
}

/** Pinta um quadrado de lado `size` centrado no ponto. */
export function paintBrush(canvas: PixelCanvas, cx: number, cy: number, size: number, color: RGBA): void {
  const x0 = cx + brushOffset(size);
  const y0 = cy + brushOffset(size);
  fillRect(canvas, { x0, y0, x1: x0 + size - 1, y1: y0 + size - 1 }, color);
}

/** Linha de Bresenham com a espessura do pincel. */
export function drawLine(
  canvas: PixelCanvas,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: RGBA,
): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;

  for (;;) {
    paintBrush(canvas, x, y, size, color);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Retangulo cheio, ou so o contorno. A espessura cresce para dentro. */
export function drawRectangle(
  canvas: PixelCanvas,
  rect: SelectionRect,
  size: number,
  filled: boolean,
  color: RGBA,
): void {
  const { x0, y0, x1, y1 } = rect;
  if (filled || size * 2 > Math.min(x1 - x0, y1 - y0)) {
    fillRect(canvas, rect, color);
    return;
  }
  fillRect(canvas, { x0, y0, x1, y1: y0 + size - 1 }, color);
  fillRect(canvas, { x0, y0: y1 - size + 1, x1, y1 }, color);
  fillRect(canvas, { x0, y0, x1: x0 + size - 1, y1 }, color);
  fillRect(canvas, { x0: x1 - size + 1, y0, x1, y1 }, color);
}

function fillRect(canvas: PixelCanvas, rect: SelectionRect, color: RGBA): void {
  const inside = clampRect(rect, canvas);
  if (!inside) return;
  for (let y = inside.y0; y <= inside.y1; y++) {
    for (let x = inside.x0; x <= inside.x1; x++) canvas.setPixel(x, y, color);
  }
}

/** Espelha uma regiao (ou a textura inteira) na horizontal. */
export function mirrorHorizontal(canvas: PixelCanvas, region: SelectionRect): void {
  const { x0, y0, x1, y1 } = region;
  for (let y = y0; y <= y1; y++) {
    let left = x0;
    let right = x1;
    while (left < right) {
      const a = canvas.getPixel(left, y);
      const b = canvas.getPixel(right, y);
      canvas.setPixel(left, y, b);
      canvas.setPixel(right, y, a);
      left++;
      right--;
    }
  }
}

/** Espelha uma regiao (ou a textura inteira) na vertical. */
export function mirrorVertical(canvas: PixelCanvas, region: SelectionRect): void {
  const { x0, y0, x1, y1 } = region;
  for (let x = x0; x <= x1; x++) {
    let top = y0;
    let bottom = y1;
    while (top < bottom) {
      const a = canvas.getPixel(x, top);
      const b = canvas.getPixel(x, bottom);
      canvas.setPixel(x, top, b);
      canvas.setPixel(x, bottom, a);
      top++;
      bottom--;
    }
  }
}

/** Gira uma regiao 90 graus (horario). Devolve false se ela nao for quadrada. */
export function rotateRegion90(canvas: PixelCanvas, region: SelectionRect): boolean {
  const { x0, y0, x1, y1 } = region;
  const size = x1 - x0 + 1;
  if (size !== y1 - y0 + 1) return false;

  const source: RGBA[][] = [];
  for (let y = 0; y < size; y++) {
    const row: RGBA[] = [];
    for (let x = 0; x < size; x++) {
      row.push(canvas.getPixel(x0 + x, y0 + y));
    }
    source.push(row);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const newX = size - 1 - y;
      const newY = x;
      canvas.setPixel(x0 + newX, y0 + newY, source[y][x]);
    }
  }
  return true;
}
