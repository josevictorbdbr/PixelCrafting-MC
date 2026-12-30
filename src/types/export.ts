import type { CategoryId } from "./texture";

/** Motivos devolvidos por `texture_entry` em core/export.rs. */
export type SkipReason =
  | "misc"
  | "armor_name"
  | "not_in_version"
  | "duplicate"
  | "invalid_name"
  | "unreadable";

export interface ExportReport {
  exported: number;
  skipped: { name: string; category: CategoryId; reason: SkipReason }[];
}
