/**Categorias fixas de texturas*/
export const CATEGORIES = [
  { id: "blocks" },
  { id: "items" },
  { id: "armor" },
  { id: "gui" },
  { id: "entities" },
  { id: "particles" },
  { id: "misc" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

/** Espelha a struct TextureSummary do Rust.*/
export interface TextureSummary {
  name: string;
  category: CategoryId;
  path: string;
  /** Muda a cada gravacao; evita mostrar uma miniatura antiga do cache. */
  version: number;
}

/** `skippedFiles`: PNGs soltos na pasta que nao puderam virar textura. */
export interface TextureList {
  textures: TextureSummary[];
  skippedFiles: string[];
}

/** Nome de uma textura do Minecraft, com o tamanho que ela tem no jogo. */
export interface TextureOption {
  name: string;
  width: number;
  height: number;
  /** O projeto ja tem uma textura com este nome. */
  exists: boolean;
}

export function textureKey(texture: TextureSummary): string {
  return `${texture.category}/${texture.name}`;
}
