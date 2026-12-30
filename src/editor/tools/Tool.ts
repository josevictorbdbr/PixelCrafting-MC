import type { PixelCanvas, PixelClip, RGBA } from "../canvas/PixelCanvas";

/** Retangulo em pixels da textura, com x0<=x1 e y0<=y1, sempre dentro dela. */
export interface SelectionRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export type FillMode = "contiguous" | "global";

/** Opcoes mostradas na faixa acima do canvas. */
export interface ToolOptions {
  brushSize: number;
  fillMode: FillMode;
  filledRectangle: boolean;
}

/**
 * Pedaco recem colado ou movido. Guarda o que havia embaixo, para poder
 * mover de novo sem levar nem apagar os pixels de baixo.
 */
export interface FloatingPiece {
  clip: PixelClip;
  x: number;
  y: number;
  /** Camada sem o pedaco. */
  base: Uint8ClampedArray;
  /** `version` do canvas com o pedaco no lugar; se mudou, ele ja foi fundido. */
  canvas: PixelCanvas;
  version: number;
}

export interface ToolContext {
  canvas: PixelCanvas;
  color: RGBA;
  options: ToolOptions;
  selection: SelectionRect | null;
  floating: FloatingPiece | null;
  /** Cor vista na tela, com todas as camadas. */
  getVisibleColor: (x: number, y: number) => RGBA;
  onColorPicked: (color: RGBA) => void;
  onSelectionChange: (selection: SelectionRect | null, floating?: FloatingPiece) => void;
  /** A acao nao pode ser aplicada. `code` e uma chave de `t.errors`. */
  onActionRejected: (code: string) => void;
}

/** Uma ferramenta nao conhece as outras: o PixelEditorEngine escolhe e repassa os eventos. */
export interface Tool {
  id: string;
  /** Pinta com a cor ativa; com o botao direito, apaga. */
  paints?: boolean;
  onPointerDown(x: number, y: number, ctx: ToolContext): void;
  onPointerMove?(x: number, y: number, ctx: ToolContext): void;
  onPointerUp?(x: number, y: number, ctx: ToolContext): void;
}

/** Ferramentas que usam `brushSize`. */
export const BRUSH_SIZE_TOOL_IDS: ReadonlySet<string> = new Set(["pencil", "eraser", "line", "rectangle"]);
