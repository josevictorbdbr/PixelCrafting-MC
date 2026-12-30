import type { Dictionary } from "../i18n";
import type { TemplateMeta } from "../types/template";

/** Embutidos sao traduzidos pelo id; os do usuario usam o nome dado na importacao. */
export function templateLabel(template: TemplateMeta, t: Dictionary): string {
  return template.isCustom ? template.name : (t.templates[template.id] ?? template.id);
}
