/**
 * Dados de um projeto como o backend os expoe ao frontend.
 * Espelha a struct ProjectSummary do Rust - id nunca e exibido ao usuario,
 * mas viaja junto para ser usado como identificador nas chamadas de backend.
 */
export interface ProjectSummary {
  id: string;
  name: string;
  mcVersion: string;
  updatedAt: string;
}

/** Limite de projetos. Espelha MAX_PROJECTS em core/project/project_model.rs. */
export const MAX_PROJECTS = 15;

/** Tamanho de um bloco comum em pixels. Espelha PACK_RESOLUTIONS do Rust. */
export const PACK_RESOLUTIONS = [16, 32, 64, 128] as const;

/** O que o usuario escolhe ao criar ou editar um projeto, alem do nome. */
export interface ProjectDetails {
  description: string;
  /** `id` de uma McVersion. */
  mcVersion: string;
  resolution: number;
}

/** Versao do Minecraft, ou um grupo delas com os mesmos caminhos. */
export interface McVersion {
  id: string;
  label: string;
}

/** Retorno de open_project: o manifest completo do projeto (project.json). */
export interface ProjectManifest extends ProjectDetails {
  id: string;
  name: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  pixelCraftVersion: string;
}
