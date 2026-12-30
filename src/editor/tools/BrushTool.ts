import type { RGBA } from "../canvas/PixelCanvas";
import { drawLine } from "./geometry";
import type { Tool, ToolContext } from "./Tool";

/** Traco livre. Liga cada ponto ao anterior, para nao falhar em movimentos rapidos. */
export abstract class BrushTool implements Tool {
  abstract id: string;
  paints = true;
  private last = { x: 0, y: 0 };

  protected abstract getColor(ctx: ToolContext): RGBA;

  onPointerDown(x: number, y: number, ctx: ToolContext): void {
    this.last = { x, y };
    this.onPointerMove(x, y, ctx);
  }

  onPointerMove(x: number, y: number, ctx: ToolContext): void {
    drawLine(ctx.canvas, this.last.x, this.last.y, x, y, ctx.options.brushSize, this.getColor(ctx));
    this.last = { x, y };
  }
}
