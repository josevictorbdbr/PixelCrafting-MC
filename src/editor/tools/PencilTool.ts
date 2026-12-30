import type { RGBA } from "../canvas/PixelCanvas";
import { BrushTool } from "./BrushTool";
import type { ToolContext } from "./Tool";

export class PencilTool extends BrushTool {
  id = "pencil";

  protected getColor(ctx: ToolContext): RGBA {
    return ctx.color;
  }
}
