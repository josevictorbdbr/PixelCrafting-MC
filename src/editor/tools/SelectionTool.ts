import { clampRect, toRect } from "./geometry";
import type { Tool, ToolContext } from "./Tool";

/** Arrastar seleciona um retangulo; um clique simples tira a selecao. */
export class SelectionTool implements Tool {
  id = "selection";
  private start = { x: 0, y: 0 };
  private isDragging = false;

  onPointerDown(x: number, y: number, ctx: ToolContext): void {
    this.start = { x, y };
    this.isDragging = false;
    ctx.onSelectionChange(null);
  }

  onPointerMove(x: number, y: number, ctx: ToolContext): void {
    if (!this.isDragging && x === this.start.x && y === this.start.y) return;
    this.isDragging = true;
    ctx.onSelectionChange(clampRect(toRect(this.start.x, this.start.y, x, y), ctx.canvas));
  }
}
