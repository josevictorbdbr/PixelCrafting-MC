import { invoke } from "@tauri-apps/api/core";
import type { TemplateMeta } from "../types/template";
import { toBytes, type BinaryResponse } from "./binary";

/** Templates valem para qualquer projeto: embutidos + os do usuario. */

export function listTemplates(): Promise<TemplateMeta[]> {
  return invoke("list_templates");
}

/** Pixels RGBA ja no tamanho pedido. */
export async function getTemplatePixels(
  id: string,
  targetWidth: number,
  targetHeight: number,
): Promise<Uint8ClampedArray> {
  const response = await invoke<BinaryResponse>("get_template_pixels", { id, targetWidth, targetHeight });
  return new Uint8ClampedArray(toBytes(response));
}

export function importCustomTemplate(sourcePath: string, name: string): Promise<TemplateMeta> {
  return invoke("import_custom_template", { sourcePath, name });
}

export function deleteCustomTemplate(id: string): Promise<void> {
  return invoke("delete_custom_template", { id });
}

/** Um embutido nunca e apagado, so ocultado. */
export function hideBuiltinTemplate(id: string): Promise<void> {
  return invoke("hide_builtin_template", { id });
}

export function hasHiddenTemplates(): Promise<boolean> {
  return invoke("has_hidden_templates");
}

export function restoreBuiltinTemplates(): Promise<void> {
  return invoke("restore_builtin_templates");
}
