import { TRANSPARENT, type RGBA } from "../canvas/PixelCanvas";
import { BrushTool } from "./BrushTool";

export class EraserTool extends BrushTool {
  id = "eraser";

  protected getColor(): RGBA {
    return TRANSPARENT;
  }
}
