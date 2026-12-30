import type { PixelCanvas, RGBA } from "../canvas/PixelCanvas";
import type { Tool, ToolContext } from "./Tool";

function isSameColor(a: RGBA, b: RGBA): boolean {
  if (a[3] === 0 && b[3] === 0) return true;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

/** Preenche so os pixels ligados ao ponto clicado (4 direcoes). */
function fillContiguous(canvas: PixelCanvas, startX: number, startY: number, target: RGBA, color: RGBA): void {
  const { width, height } = canvas;
  const visited = new Uint8Array(width * height);
  const stack = [startY * width + startX];

  while (stack.length > 0) {
    const index = stack.pop() as number;
    if (visited[index]) continue;
    visited[index] = 1;

    const x = index % width;
    const y = Math.floor(index / width);
    if (!isSameColor(canvas.getPixel(x, y), target)) continue;
    canvas.setPixel(x, y, color);

    if (x > 0) stack.push(index - 1);
    if (x < width - 1) stack.push(index + 1);
    if (y > 0) stack.push(index - width);
    if (y < height - 1) stack.push(index + width);
  }
}

function fillGlobal(canvas: PixelCanvas, target: RGBA, color: RGBA): void {
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (isSameColor(canvas.getPixel(x, y), target)) canvas.setPixel(x, y, color);
    }
  }
}

export class BucketTool implements Tool {
  id = "bucket";
  paints = true;

  onPointerDown(x: number, y: number, ctx: ToolContext): void {
    const target = ctx.canvas.getPixel(x, y);
    if (isSameColor(target, ctx.color)) return;
    if (ctx.options.fillMode === "global") fillGlobal(ctx.canvas, target, ctx.color);
    else fillContiguous(ctx.canvas, x, y, target, ctx.color);
  }
}
