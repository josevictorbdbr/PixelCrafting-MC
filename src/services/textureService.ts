import { invoke } from "@tauri-apps/api/core";
import type { TextureData } from "../editor/PixelEditorEngine";
import type { TextureList, TextureOption, TextureSummary } from "../types/texture";
import type { TextureSize } from "../utils/textureSize";
import { toBytes, type BinaryResponse } from "./binary";
import { decodeLayers, encodeLayers, type SaveTarget } from "./layerCodec";

/**
 * Unico ponto de contato com os commands de textura. O Tauri converte as
 * chaves camelCase daqui para os parametros snake_case do Rust.
 */

export function listTextures(projectId: string): Promise<TextureList> {
  return invoke("list_textures", { projectId });
}

/** Nomes de textura do Minecraft para a categoria, na versao do projeto. */
export function listTextureOptions(projectId: string, category: string): Promise<TextureOption[]> {
  return invoke("list_texture_options", { projectId, category });
}

export function createTexture(
  projectId: string,
  category: string,
  name: string,
  { width, height }: TextureSize,
): Promise<TextureSummary> {
  return invoke("create_texture", { projectId, category, name, width, height });
}

/** Manda para a Lixeira. */
export function deleteTexture(projectId: string, category: string, name: string): Promise<void> {
  return invoke("delete_texture", { projectId, category, name });
}

/** Muda o nome e/ou a categoria. */
export function renameTexture(
  projectId: string,
  texture: TextureSummary,
  newCategory: string,
  newName: string,
): Promise<TextureSummary> {
  return invoke("rename_texture", {
    projectId,
    category: texture.category,
    name: texture.name,
    newCategory,
    newName,
  });
}

export function importTexture(
  projectId: string,
  category: string,
  sourcePath: string,
  name: string,
): Promise<TextureSummary> {
  return invoke("import_texture", { projectId, category, sourcePath, name });
}

/** Copia o PNG final para um caminho escolhido pelo usuario. */
export function exportTexture(
  projectId: string,
  category: string,
  name: string,
  destinationPath: string,
): Promise<void> {
  return invoke("export_texture", { projectId, category, name, destinationPath });
}

/** Usado para avisar antes de importar uma imagem pesada demais. */
export function fileSizeBytes(path: string): Promise<number> {
  return invoke("file_size_bytes", { path });
}

export async function loadTextureLayers({ projectId, category, name }: SaveTarget): Promise<TextureData> {
  const response = await invoke<BinaryResponse>("load_texture_layers", { projectId, category, name });
  return decodeLayers(toBytes(response));
}

export function saveTextureLayers(target: SaveTarget, texture: TextureData): Promise<void> {
  return invoke("save_texture_layers", encodeLayers(target, texture));
}

/** "Salvar como": cria uma textura nova, sem sobrescrever. */
export function saveTextureLayersAs(target: SaveTarget, texture: TextureData): Promise<TextureSummary> {
  return invoke("save_texture_layers_as", encodeLayers(target, texture));
}

/** Muda o tamanho da tela em todas as camadas, sem esticar o desenho. */
export function resizeTexture(
  { projectId, category, name }: SaveTarget,
  width: number,
  height: number,
): Promise<TextureSummary> {
  return invoke("resize_texture", { projectId, category, name, width, height });
}
