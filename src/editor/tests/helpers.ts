import { PixelEditorEngine } from "../PixelEditorEngine";
import type { RGBA } from "../canvas/PixelCanvas";

export const RED: RGBA = [255, 0, 0, 255];
export const BLUE: RGBA = [0, 0, 255, 255];

export function createEngine(width = 16, height = 16): PixelEditorEngine {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const layer = { id: "base", name: "Base", visible: true, opacity: 100, pixels };
  const engine = new PixelEditorEngine({ width, height, activeLayerId: "base", layers: [layer] });
  engine.setActiveColor(RED);
  return engine;
}

/** Arrasta a ferramenta passando so pelos pontos dados, como um mouse rapido. */
export function drag(engine: PixelEditorEngine, tool: string, points: [number, number][], erase = false): void {
  engine.setActiveTool(tool);
  const [first, ...rest] = points;
  engine.pointerDown(...first, erase);
  for (const point of rest) engine.pointerMove(...point);
  engine.pointerUp(...points[points.length - 1]);
}

/** Pixels pintados da camada ativa, no formato "x,y". */
export function painted(engine: PixelEditorEngine): string[] {
  const { canvas } = engine.stack.active;
  const found: string[] = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (canvas.getPixel(x, y)[3] > 0) found.push(`${x},${y}`);
    }
  }
  return found;
}
