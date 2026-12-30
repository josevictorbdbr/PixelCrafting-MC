import { mirrorHorizontal, regionOrWhole } from "./geometry";
import type { Tool, ToolContext } from "./Tool";

/** Espelha a selecao, ou a camada inteira. Age no clique do botao. */
export class MirrorHorizontalTool implements Tool {
  id = "mirror-h";

  onPointerDown(_x: number, _y: number, ctx: ToolContext): void {
    mirrorHorizontal(ctx.canvas, regionOrWhole(ctx.canvas, ctx.selection));
  }
}
