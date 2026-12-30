import { useTranslation } from "../../i18n/useTranslation";
import { CATEGORIES, type CategoryId } from "../../types/texture";
import { CategoryIcon } from "./CategoryIcon";

interface CategorySidebarProps {
  current: CategoryId;
  counts: Record<CategoryId, number>;
  onSelect: (category: CategoryId) => void;
}

/** Categorias com a quantidade de texturas. O clique rola ate a secao. */
export function CategorySidebar({ current, counts, onSelect }: CategorySidebarProps) {
  const t = useTranslation();
  return (
    <nav className="w-44 shrink-0 border-r border-line py-3 overflow-y-auto">
      {CATEGORIES.map(({ id }) => {
        const isCurrent = id === current;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={isCurrent}
            className={`w-full flex items-center gap-2.5 px-4 py-2 text-body border-l-2 transition-colors cursor-pointer ${
              isCurrent ? "border-accent bg-panel text-ink" : "border-transparent text-muted hover:text-ink hover:bg-panel/50"
            }`}
          >
            <CategoryIcon category={id} />
            <span className="flex-1 text-left truncate">{t.categories[id]}</span>
            <span className="text-caption text-muted tabular-nums">{counts[id]}</span>
          </button>
        );
      })}
    </nav>
  );
}
