import { PixelCanvas } from "../canvas/PixelCanvas";

/** Uma camada carregada do backend ou pronta para salvar. */
export interface LayerData {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  pixels: Uint8ClampedArray;
}

/** `id` e gravado no disco: e assim que o backend sabe qual PNG regravar. */
export class Layer {
  readonly id: string;
  readonly name: string;
  readonly canvas: PixelCanvas;
  visible: boolean;
  /** 0 a 100 */
  opacity: number;

  constructor(id: string, name: string, canvas: PixelCanvas, visible = true, opacity = 100) {
    this.id = id;
    this.name = name;
    this.canvas = canvas;
    this.visible = visible;
    this.opacity = opacity;
  }
}
