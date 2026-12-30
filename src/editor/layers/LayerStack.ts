import { PixelCanvas } from "../canvas/PixelCanvas";
import { ValueCommand, type Command } from "../history/Command";
import { compositeLayers } from "./composite";
import { Layer, type LayerData } from "./Layer";

export const MAX_LAYERS = 6;

interface StackState {
  layers: Layer[];
  activeId: string;
}

/**
 * Lista de camadas de uma textura. `layers[0]` e o topo, como no backend.
 * Cada mudanca desfazivel e entregue ao engine por `onCommand`.
 */
export class LayerStack {
  readonly width: number;
  readonly height: number;
  layers: Layer[];
  activeId: string;

  private readonly onCommand: (command: Command) => void;
  private opacityEdit: { layer: Layer; before: number } | null = null;
  private composite: { key: string; pixels: Uint8ClampedArray<ArrayBuffer> } | null = null;

  constructor(
    width: number,
    height: number,
    layers: LayerData[],
    activeId: string,
    onCommand: (command: Command) => void,
  ) {
    this.width = width;
    this.height = height;
    this.layers = layers.map(
      (data) => new Layer(data.id, data.name, new PixelCanvas(width, height, data.pixels), data.visible, data.opacity),
    );
    this.activeId = this.layers.some((layer) => layer.id === activeId) ? activeId : this.layers[0].id;
    this.onCommand = onCommand;
  }

  get active(): Layer {
    return this.layers.find((layer) => layer.id === this.activeId) ?? this.layers[0];
  }

  get isFull(): boolean {
    return this.layers.length >= MAX_LAYERS;
  }

  /** Imagem final. So recalcula quando alguma camada mudou. */
  getComposite(): Uint8ClampedArray<ArrayBuffer> {
    const key = this.layers.map((l) => `${l.id}:${l.canvas.version}:${l.visible}:${l.opacity}`).join("|");
    if (this.composite?.key !== key) {
      this.composite = { key, pixels: compositeLayers(this.layers, this.width, this.height) };
    }
    return this.composite.pixels;
  }

  /** Cria uma camada no topo e a ativa. `pixels` vem de um template, quando houver. */
  add(name: string, pixels?: Uint8ClampedArray): void {
    if (this.isFull) return;
    const layer = new Layer(crypto.randomUUID(), name, new PixelCanvas(this.width, this.height, pixels));
    this.changeList({ layers: [layer, ...this.layers], activeId: layer.id });
  }

  /** Remove uma camada. A ultima nunca sai; se era a ativa, ativa a vizinha. */
  remove(id: string): void {
    const index = this.layers.findIndex((layer) => layer.id === id);
    if (index === -1 || this.layers.length <= 1) return;
    const layers = this.layers.filter((layer) => layer.id !== id);
    const neighbor = layers[Math.min(index, layers.length - 1)];
    this.changeList({ layers, activeId: this.activeId === id ? neighbor.id : this.activeId });
  }

  /** `offset` -1 aproxima do topo, +1 afasta. */
  move(id: string, offset: -1 | 1): void {
    const from = this.layers.findIndex((layer) => layer.id === id);
    const to = from + offset;
    if (from === -1 || to < 0 || to >= this.layers.length) return;
    const layers = [...this.layers];
    [layers[from], layers[to]] = [layers[to], layers[from]];
    this.changeList({ layers, activeId: this.activeId });
  }

  setVisible(layer: Layer, visible: boolean): void {
    if (layer.visible === visible) return;
    const apply = (value: boolean) => {
      layer.visible = value;
    };
    apply(visible);
    this.onCommand(new ValueCommand(apply, !visible, visible));
  }

  /** Muda a opacidade sem gravar no historico (arraste do controle). */
  previewOpacity(layer: Layer, opacity: number): void {
    if (this.opacityEdit?.layer !== layer) {
      this.commitOpacity();
      this.opacityEdit = { layer, before: layer.opacity };
    }
    layer.opacity = opacity;
  }

  /** Transforma o arraste inteiro em uma unica entrada do historico. */
  commitOpacity(): void {
    const edit = this.opacityEdit;
    this.opacityEdit = null;
    if (!edit || edit.before === edit.layer.opacity) return;
    const { layer, before } = edit;
    const apply = (value: number) => {
      layer.opacity = value;
    };
    this.onCommand(new ValueCommand(apply, before, layer.opacity));
  }

  private changeList(next: StackState): void {
    const before: StackState = { layers: this.layers, activeId: this.activeId };
    const apply = (state: StackState) => {
      this.layers = state.layers;
      this.activeId = state.activeId;
    };
    apply(next);
    // Uma camada removida continua na memoria enquanto puder ser desfeita.
    const listChanged = before.layers.length !== next.layers.length;
    this.onCommand(new ValueCommand(apply, before, next, listChanged ? this.width * this.height * 4 : 0));
  }
}
