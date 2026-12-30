export type RGBA = [number, number, number, number];

export const TRANSPARENT: RGBA = [0, 0, 0, 0];

/** Recorte retangular de pixels RGBA. */
export interface PixelClip {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Pixels de uma camada. Nao conhece ferramentas, zoom nem tela. */
export class PixelCanvas {
  readonly width: number;
  readonly height: number;
  /** Muda a cada alteracao de pixel; serve para saber se um cache ainda vale. */
  version = 0;
  private data: Uint8ClampedArray;

  constructor(width: number, height: number, data?: Uint8ClampedArray) {
    this.width = width;
    this.height = height;
    this.data = data ?? new Uint8ClampedArray(width * height * 4);
  }

  get pixels(): Uint8ClampedArray {
    return this.data;
  }

  /** Fora dos limites devolve transparente. */
  getPixel(x: number, y: number): RGBA {
    if (!this.inBounds(x, y)) return TRANSPARENT;
    const i = (y * this.width + x) * 4;
    const d = this.data;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  }

  /** Fora dos limites nao faz nada. */
  setPixel(x: number, y: number, color: RGBA): void {
    if (!this.inBounds(x, y)) return;
    this.data.set(color, (y * this.width + x) * 4);
    this.version++;
  }

  /** Copia usada para comparar ou voltar ao estado atual. */
  snapshot(): Uint8ClampedArray {
    return this.data.slice();
  }

  restore(snapshot: Uint8ClampedArray): void {
    this.data.set(snapshot);
    this.version++;
  }

  /** Substitui um retangulo inteiro, inclusive os pixels transparentes. */
  replaceRegion(clip: PixelClip, x: number, y: number): void {
    const rowLength = clip.width * 4;
    for (let row = 0; row < clip.height; row++) {
      const source = clip.data.subarray(row * rowLength, (row + 1) * rowLength);
      this.data.set(source, ((y + row) * this.width + x) * 4);
    }
    this.version++;
  }

  private inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }
}
