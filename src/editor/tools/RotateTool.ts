import { regionOrWhole, rotateRegion90 } from "./geometry";
import type { Tool, ToolContext } from "./Tool";

/** Gira 90 graus a selecao, ou a camada inteira. So funciona em area quadrada. */
export class RotateTool implements Tool {
  id = "rotate";

  onPointerDown(_x: number, _y: number, ctx: ToolContext): void {
    const applied = rotateRegion90(ctx.canvas, regionOrWhole(ctx.canvas, ctx.selection));
    if (!applied) ctx.onActionRejected("rotate_requires_square_region");
  }
}
