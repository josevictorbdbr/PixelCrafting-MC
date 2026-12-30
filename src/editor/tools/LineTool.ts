import { drawLine } from "./geometry";
import { ShapeTool } from "./ShapeTool";
import type { ToolContext } from "./Tool";

export class LineTool extends ShapeTool {
  id = "line";

  protected draw(ctx: ToolContext, x0: number, y0: number, x1: number, y1: number): void {
    drawLine(ctx.canvas, x0, y0, x1, y1, ctx.options.brushSize, ctx.color);
  }
}
