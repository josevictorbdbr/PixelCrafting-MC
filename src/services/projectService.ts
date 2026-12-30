import { invoke } from "@tauri-apps/api/core";
import type { McVersion, ProjectDetails, ProjectManifest, ProjectSummary } from "../types/project";
import type { ExportReport } from "../types/export";
import { toBytes, type BinaryResponse } from "./binary";

/**
 * Unico ponto de contato com os Tauri commands de projeto.
 * Nenhum componente deve chamar invoke() diretamente - tudo passa por aqui.
 * Erros vindos do backend chegam como `{ code, params }` (ver AppError em
 * core/error.rs e AppErrorPayload em types/error.ts)
 * `translateError(t, err)` (i18n/errors.ts) antes de exibir ao usuario.
 */

export function listProjects(): Promise<ProjectSummary[]> {
  return invoke("list_projects");
}

/** Versoes aceitas, da mais antiga para a mais nova. */
export function listMinecraftVersions(): Promise<McVersion[]> {
  return invoke("list_minecraft_versions");
}

/** `iconPath` vem do dialogo nativo; null usa o icone padrao. */
export function createProject(
  name: string,
  details: ProjectDetails,
  iconPath: string | null,
): Promise<ProjectSummary> {
  return invoke("create_project", { name, details, iconPath });
}

/** Manda para a Lixeira. */
export function deleteProject(id: string): Promise<void> {
  return invoke("delete_project", { id });
}

export function openProject(id: string): Promise<ProjectManifest> {
  return invoke("open_project", { id });
}

export function updateProject(id: string, details: ProjectDetails): Promise<ProjectManifest> {
  return invoke("update_project", { id, details });
}

/** `sourcePath` vem do dialogo nativo de escolha de arquivo. */
export function setProjectIcon(id: string, sourcePath: string): Promise<void> {
  return invoke("set_project_icon", { id, sourcePath });
}

export function removeProjectIcon(id: string): Promise<void> {
  return invoke("remove_project_icon", { id });
}

/** `null` quando o projeto nao tem icone. */
export async function readProjectIcon(id: string): Promise<Blob | null> {
  const bytes = toBytes(await invoke<BinaryResponse>("read_project_icon", { id }));
  return bytes.length > 0 ? new Blob([bytes], { type: "image/png" }) : null;
}

/** `destinationPath` vem do dialogo nativo "Salvar como" (filtro .zip). */
export function exportProjectAsResourcePack(
  projectId: string,
  mcVersion: string,
  destinationPath: string,
): Promise<ExportReport> {
  return invoke("export_project_as_resource_pack", { projectId, mcVersion, destinationPath });
}
