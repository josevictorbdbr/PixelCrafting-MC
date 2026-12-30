import type { PixelCanvas } from "../canvas/PixelCanvas";
import { clampRect, clearRegion, clipRect, copyRegion, drawClip } from "./geometry";
import type { FloatingPiece, Tool, ToolContext } from "./Tool";

type Piece = Pick<FloatingPiece, "clip" | "x" | "y" | "base">;

/** Move os pixels da selecao. Sem selecao, nao faz nada. */
export class MoveSelectionTool implements Tool {
  id = "move-selection";
  private piece: Piece | null = null;
  private start = { x: 0, y: 0 };

  onPointerDown(x: number, y: number, ctx: ToolContext): void {
    this.start = { x, y };
    this.piece = this.takePiece(ctx);
  }

  onPointerMove(x: number, y: number, ctx: ToolContext): void {
    if (!this.piece) return;
    const { clip, base } = this.piece;
    const left = this.piece.x + x - this.start.x;
    const top = this.piece.y + y - this.start.y;
    ctx.canvas.restore(base);
    drawClip(ctx.canvas, clip, left, top);

    const selection = clampRect(clipRect(clip, left, top), ctx.canvas);
    const { canvas } = ctx;
    ctx.onSelectionChange(selection, { clip, base, x: left, y: top, canvas, version: canvas.version });
  }

  onPointerUp(x: number, y: number, ctx: ToolContext): void {
    if (x !== this.start.x || y !== this.start.y) this.onPointerMove(x, y, ctx);
    this.piece = null;
  }

  private takePiece({ canvas, selection, floating }: ToolContext): Piece | null {
    if (!selection) return null;
    if (floating && isStillFloating(floating, canvas)) return floating;

    const clip = copyRegion(canvas, selection);
    const before = canvas.snapshot();
    clearRegion(canvas, selection);
    const base = canvas.snapshot();
    canvas.restore(before);
    return { clip, x: selection.x0, y: selection.y0, base };
  }
}

function isStillFloating(floating: FloatingPiece, canvas: PixelCanvas): boolean {
  return floating.canvas === canvas && floating.version === canvas.version;
}
