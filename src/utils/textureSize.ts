import type { CategoryId } from "../types/texture";

export interface TextureSize {
  width: number;
  height: number;
}

/** Espelha MAX_RESOLUTION do Rust. */
export const MAX_TEXTURE_SIZE = 1024;

const BASE_SIZE = 16;
/** 16x, 32x, 64x e 128x. */
const SCALES = [1, 2, 4, 8];
const SQUARE_SIZES = [16, 32, 64, 128, 256, 512, 1024];

/** Tamanho para nomes que o jogo nao conhece: folha de armadura, tela de GUI ou um bloco. */
export function defaultSize(category: CategoryId): TextureSize {
  if (category === "armor") return { width: 64, height: 32 };
  if (category === "gui") return { width: 256, height: 256 };
  return { width: BASE_SIZE, height: BASE_SIZE };
}

/** Aumenta um tamanho do jogo para a resolucao do projeto, sem passar do limite. */
export function scaleToPack(size: TextureSize, packResolution: number): TextureSize {
  const wanted = packResolution / BASE_SIZE;
  const scale = SCALES.findLast((value) => value <= wanted && fits(size, value)) ?? 1;
  return { width: size.width * scale, height: size.height * scale };
}

/** Texturas do jogo so aumentam na mesma proporcao; as proprias quadradas aceitam qualquer quadrado. */
export function sizeChoices(size: TextureSize, isGameTexture: boolean): TextureSize[] {
  if (!isGameTexture && size.width === size.height) {
    return SQUARE_SIZES.map((side) => ({ width: side, height: side }));
  }
  return SCALES.filter((scale) => scale === 1 || fits(size, scale)).map((scale) => ({
    width: size.width * scale,
    height: size.height * scale,
  }));
}

export function sizeLabel({ width, height }: TextureSize): string {
  return `${width}x${height}`;
}

/** Numero digitado, ou null se ainda nao for um lado valido. */
export function parseSide(text: string, min: number): number | null {
  const value = Number(text);
  return Number.isInteger(value) && value >= min && value <= MAX_TEXTURE_SIZE ? value : null;
}

function fits({ width, height }: TextureSize, scale: number): boolean {
  return Math.max(width, height) * scale <= MAX_TEXTURE_SIZE;
}
