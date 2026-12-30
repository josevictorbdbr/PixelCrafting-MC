import type { Tool, ToolContext } from "./Tool";

export class EyedropperTool implements Tool {
  id = "eyedropper";

  onPointerDown(x: number, y: number, ctx: ToolContext): void {
    const color = ctx.getVisibleColor(x, y);
    // Um pixel vazio nao tem cor: pega-lo deixaria o lapis invisivel.
    if (color[3] > 0) ctx.onColorPicked(color);
  }

  onPointerMove(x: number, y: number, ctx: ToolContext): void {
    this.onPointerDown(x, y, ctx);
  }
}
