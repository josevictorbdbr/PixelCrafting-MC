import { mirrorVertical, regionOrWhole } from "./geometry";
import type { Tool, ToolContext } from "./Tool";

/** Espelha a selecao, ou a camada inteira. Age no clique do botao. */
export class MirrorVerticalTool implements Tool {
  id = "mirror-v";

  onPointerDown(_x: number, _y: number, ctx: ToolContext): void {
    mirrorVertical(ctx.canvas, regionOrWhole(ctx.canvas, ctx.selection));
  }
}
