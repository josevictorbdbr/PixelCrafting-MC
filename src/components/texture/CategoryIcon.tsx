import type { CategoryId } from "../../types/texture";
import { CATEGORY_ICONS } from "./categoryIcons";

/** Junta os pixels vizinhos de cada linha em um retângulo só. */
function toPath(rows: readonly string[], pattern: RegExp): string {
  return rows
    .flatMap((row, y) =>
      [...row.matchAll(pattern)].map(({ 0: run, index }) => `M${index} ${y}h${run.length}v1h-${run.length}z`),
    )
    .join("");
}

/** Ícone em pixel art, na cor do texto. O tamanho fica em 16 para cada pixel do desenho sair inteiro. */
export function CategoryIcon({ category }: { category: CategoryId }) {
  const rows = CATEGORY_ICONS[category];
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" className="size-4 shrink-0" aria-hidden>
      <path d={toPath(rows, /#+/g)} />
      <path d={toPath(rows, /\++/g)} opacity={0.45} />
    </svg>
  );
}
