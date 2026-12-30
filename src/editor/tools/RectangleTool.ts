import { drawRectangle, toRect } from "./geometry";
import { ShapeTool } from "./ShapeTool";
import type { ToolContext } from "./Tool";

export class RectangleTool extends ShapeTool {
  id = "rectangle";

  protected draw(ctx: ToolContext, x0: number, y0: number, x1: number, y1: number): void {
    const { brushSize, filledRectangle } = ctx.options;
    drawRectangle(ctx.canvas, toRect(x0, y0, x1, y1), brushSize, filledRectangle, ctx.color);
  }
}
