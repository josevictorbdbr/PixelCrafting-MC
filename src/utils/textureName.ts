/** Adapta um texto ao que o Minecraft aceita em nomes de textura (a-z 0-9 _ - . e / para subpastas). */
export function toTextureName(text: string): string {
  return text
    .normalize("NFD")
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/\\/g, "/")
    .replace(/[^a-z0-9_./-]/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/^\//, "");
}

/** Nome sugerido para um arquivo escolhido no disco. */
export function textureNameFromPath(path: string): string {
  return toTextureName(fileName(path).replace(/\.png$/i, "").trim());
}

export function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/** Primeiro nome livre: "Espada", "Espada 2", "Espada 3"... */
export function uniqueName(base: string, used: string[]): string {
  let name = base;
  for (let n = 2; used.includes(name); n++) name = `${base} ${n}`;
  return name;
}
