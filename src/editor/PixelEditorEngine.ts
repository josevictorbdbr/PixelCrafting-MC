import { TRANSPARENT, type PixelCanvas, type PixelClip, type RGBA } from "./canvas/PixelCanvas";
import { diffPixels } from "./canvas/pixelDiff";
import { CommandGroup, PixelsCommand, ValueCommand, type Command } from "./history/Command";
import { HistoryManager } from "./history/HistoryManager";
import type { Layer, LayerData } from "./layers/Layer";
import { LayerStack } from "./layers/LayerStack";
import { clampRect, clearRegion, clipRect, copyRegion, drawClip, regionOrWhole } from "./tools/geometry";
import type { FloatingPiece, SelectionRect, ToolContext, ToolOptions } from "./tools/Tool";
import { ToolRegistry } from "./tools/ToolRegistry";

/** Estado completo de uma textura, como carregado e salvo. */
export interface TextureData {
  width: number;
  height: number;
  activeLayerId: string;
  layers: LayerData[];
}

/** Recorte copiado. Fica fora do engine para colar em outra textura. */
let clipboard: { clip: PixelClip; x: number; y: number } | null = null;

const SELECTION_TOOL_IDS = new Set(["selection", "move-selection"]);

/** Traco em andamento, com o estado de antes dele. */
interface Stroke {
  canvas: PixelCanvas;
  before: Uint8ClampedArray;
  selection: SelectionRect | null;
  color: RGBA;
}

/** Liga camadas, ferramentas e historico de uma textura aberta no Editor. */
export class PixelEditorEngine {
  readonly width: number;
  readonly height: number;
  readonly history = new HistoryManager();
  readonly stack: LayerStack;

  activeToolId = "pencil";
  activeColor: RGBA = [0, 0, 0, 255];
  options: ToolOptions = { brushSize: 1, fillMode: "contiguous", filledRectangle: false };
  selection: SelectionRect | null = null;

  /** Sobe a cada mudanca no conteudo; comparar com a ultima salva diz se falta salvar. */
  revision = 0;
  private savedRevision = 0;

  /** Algo visivel mudou (inclusive selecao e opcoes). */
  onChange: () => void = () => {};
  onColorPicked: (color: RGBA) => void = () => {};
  onActionRejected: (code: string) => void = () => {};

  private stroke: Stroke | null = null;
  private floating: FloatingPiece | null = null;

  constructor(data: TextureData) {
    this.width = data.width;
    this.height = data.height;
    this.stack = new LayerStack(data.width, data.height, data.layers, data.activeLayerId, (command) =>
      this.pushCommand(command),
    );
  }

  // Salvamento

  get isDirty(): boolean {
    return this.revision !== this.savedRevision;
  }

  /** `revision` e a que foi gravada: um traco feito durante o save continua pendente. */
  markSaved(revision: number): void {
    this.savedRevision = revision;
    this.onChange();
  }

  toTextureData(): TextureData {
    return {
      width: this.width,
      height: this.height,
      activeLayerId: this.stack.activeId,
      layers: this.stack.layers.map(({ id, name, visible, opacity, canvas }) => ({
        id,
        name,
        visible,
        opacity,
        pixels: canvas.pixels,
      })),
    };
  }

  // Ferramentas

  setActiveTool(id: string): void {
    this.cancelStroke();
    this.activeToolId = id;
    if (!SELECTION_TOOL_IDS.has(id)) this.setSelection(null);
    this.onChange();
  }

  setActiveColor(color: RGBA): void {
    this.activeColor = color;
  }

  get maxBrushSize(): number {
    return Math.min(this.width, this.height, 64);
  }

  setOptions(changes: Partial<ToolOptions>): void {
    const options = { ...this.options, ...changes };
    options.brushSize = Math.max(1, Math.min(Math.round(options.brushSize), this.maxBrushSize));
    this.options = options;
    this.onChange();
  }

  /** `erase` e o botao direito: a mesma ferramenta, pintando transparente. */
  pointerDown(x: number, y: number, erase = false): void {
    const tool = ToolRegistry.get(this.activeToolId);
    if (!tool || this.stroke || (erase && !tool.paints)) return;
    const { canvas } = this.stack.active;
    this.stroke = {
      canvas,
      before: canvas.snapshot(),
      selection: this.selection,
      color: erase ? TRANSPARENT : this.activeColor,
    };
    tool.onPointerDown(x, y, this.buildContext());
    this.onChange();
  }

  pointerMove(x: number, y: number): void {
    if (!this.stroke) return;
    ToolRegistry.get(this.activeToolId)?.onPointerMove?.(x, y, this.buildContext());
    this.onChange();
  }

  pointerUp(x: number, y: number): void {
    if (!this.stroke) return;
    ToolRegistry.get(this.activeToolId)?.onPointerUp?.(x, y, this.buildContext());
    this.finishStroke();
  }

  /** Grava o traco como esta. Sem isto, um traco preso bloquearia o desfazer. */
  finishStroke(): void {
    if (!this.stroke) return;
    const { canvas, before, selection } = this.stroke;
    this.stroke = null;
    this.commitPixels(canvas, before, selection);
  }

  /** Descarta o traco em andamento (o sistema tirou o ponteiro do canvas). */
  cancelStroke(): void {
    if (!this.stroke) return;
    this.stroke.canvas.restore(this.stroke.before);
    this.stroke = null;
    this.floating = null;
    this.onChange();
  }

  /** Espelhar e rotacionar: agem no clique do botao. */
  applyInstantTool(id: string): void {
    this.editActiveLayer(() => ToolRegistry.get(id)?.onPointerDown(0, 0, this.buildContext()));
  }

  // Selecao

  setSelection(selection: SelectionRect | null, floating: FloatingPiece | null = null): void {
    this.selection = selection;
    this.floating = floating;
    this.onChange();
  }

  selectAll(): void {
    this.setSelection(regionOrWhole(this, null));
  }

  clearSelectedPixels(): void {
    const { selection } = this;
    if (selection) this.editActiveLayer((canvas) => clearRegion(canvas, selection));
  }

  /** Copia a selecao, ou a camada inteira se nao houver nenhuma. */
  copy(): void {
    const region = regionOrWhole(this, this.selection);
    clipboard = { clip: copyRegion(this.stack.active.canvas, region), x: region.x0, y: region.y0 };
    this.onChange();
  }

  cut(): void {
    if (!this.selection) return;
    this.copy();
    this.clearSelectedPixels();
  }

  get canPaste(): boolean {
    return clipboard !== null;
  }

  /** Cola na camada ativa, no lugar de origem, e deixa o pedaco solto para mover. */
  paste(): void {
    if (!clipboard || this.stroke) return;
    const { clip } = clipboard;
    const x = Math.max(0, Math.min(clipboard.x, this.width - clip.width));
    const y = Math.max(0, Math.min(clipboard.y, this.height - clip.height));
    const { canvas } = this.stack.active;
    const base = canvas.snapshot();
    this.editActiveLayer(() => {
      drawClip(canvas, clip, x, y);
      const selection = clampRect(clipRect(clip, x, y), this);
      this.setSelection(selection, { clip, x, y, base, canvas, version: canvas.version });
    });
  }

  // Historico

  undo(): void {
    if (this.stroke) return;
    this.stack.commitOpacity();
    if (!this.history.canUndo) return;
    this.history.undo();
    this.revision++;
    this.onChange();
  }

  redo(): void {
    if (this.stroke || !this.history.canRedo) return;
    this.history.redo();
    this.revision++;
    this.onChange();
  }

  // Camadas

  setActiveLayer(id: string): void {
    this.cancelStroke();
    this.stack.activeId = id;
    this.onChange();
  }

  previewLayerOpacity(layer: Layer, opacity: number): void {
    this.stack.previewOpacity(layer, opacity);
    this.revision++;
    this.onChange();
  }

  private buildContext(): ToolContext {
    return {
      canvas: this.stroke?.canvas ?? this.stack.active.canvas,
      color: this.stroke?.color ?? this.activeColor,
      options: this.options,
      selection: this.selection,
      floating: this.floating,
      getVisibleColor: (x, y) => this.getVisibleColor(x, y),
      onColorPicked: (color) => this.onColorPicked(color),
      onSelectionChange: (selection, floating) => this.setSelection(selection, floating),
      onActionRejected: (code) => this.onActionRejected(code),
    };
  }

  private getVisibleColor(x: number, y: number): RGBA {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return TRANSPARENT;
    const i = (y * this.width + x) * 4;
    const [r, g, b, a] = this.stack.getComposite().subarray(i, i + 4);
    return [r, g, b, a];
  }

  private editActiveLayer(edit: (canvas: PixelCanvas) => void): void {
    if (this.stroke) return;
    const { canvas } = this.stack.active;
    const before = canvas.snapshot();
    const { selection } = this;
    edit(canvas);
    this.commitPixels(canvas, before, selection);
  }

  /** So entra no historico se algum pixel mudou de verdade. */
  private commitPixels(canvas: PixelCanvas, before: Uint8ClampedArray, selection: SelectionRect | null): void {
    const diff = diffPixels(before, canvas.pixels, this.width);
    if (!diff) {
      this.onChange();
      return;
    }
    const pixels = new PixelsCommand(canvas, diff);
    if (selection === this.selection) this.pushCommand(pixels);
    else this.pushCommand(new CommandGroup([pixels, this.selectionCommand(selection, this.selection)]));
  }

  /** Mover e colar mudam a selecao junto com os pixels. */
  private selectionCommand(before: SelectionRect | null, after: SelectionRect | null): Command {
    const apply = (selection: SelectionRect | null) => {
      if (SELECTION_TOOL_IDS.has(this.activeToolId)) this.setSelection(selection);
    };
    return new ValueCommand(apply, before, after);
  }

  private pushCommand(command: Command): void {
    this.stack.commitOpacity();
    this.history.push(command);
    this.revision++;
    this.onChange();
  }
}
