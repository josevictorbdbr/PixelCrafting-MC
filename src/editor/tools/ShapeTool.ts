import type { Tool, ToolContext } from "./Tool";

/** Forma definida por dois pontos, redesenhada a cada movimento. */
export abstract class ShapeTool implements Tool {
  abstract id: string;
  paints = true;
  private start = { x: 0, y: 0 };
  private before: Uint8ClampedArray | null = null;

  protected abstract draw(ctx: ToolContext, x0: number, y0: number, x1: number, y1: number): void;

  onPointerDown(x: number, y: number, ctx: ToolContext): void {
    this.start = { x, y };
    this.before = ctx.canvas.snapshot();
    this.draw(ctx, x, y, x, y);
  }

  onPointerMove(x: number, y: number, ctx: ToolContext): void {
    if (!this.before) return;
    ctx.canvas.restore(this.before);
    this.draw(ctx, this.start.x, this.start.y, x, y);
  }

  onPointerUp(x: number, y: number, ctx: ToolContext): void {
    this.onPointerMove(x, y, ctx);
    this.before = null;
  }
}
