import type { Ref } from "react";
import { useTranslation } from "../../i18n/useTranslation";
import { textureKey, type CategoryId, type TextureSummary } from "../../types/texture";
import { CategoryIcon } from "./CategoryIcon";
import { TextureThumbnail } from "./TextureThumbnail";

interface CategorySectionProps {
  ref: Ref<HTMLElement>;
  category: CategoryId;
  textures: TextureSummary[];
  selectedKey: string | null;
  onSelect: (texture: TextureSummary) => void;
  onOpen: (texture: TextureSummary) => void;
}

export function CategorySection({ ref, category, textures, selectedKey, onSelect, onOpen }: CategorySectionProps) {
  const t = useTranslation();
  return (
    <section ref={ref} className="scroll-mt-4">
      <h2 className="flex items-center gap-2 text-section-title text-ink mb-3">
        <CategoryIcon category={category} />
        {t.categories[category]}
      </h2>
      {textures.length === 0 ? (
        <p className="text-caption text-muted">{t.texture.emptyGrid}</p>
      ) : (
        <div className="flex flex-wrap gap-thumb-gap">
          {textures.map((texture) => (
            <TextureThumbnail
              // A versao na key refaz a imagem depois de uma falha antiga.
              key={`${textureKey(texture)}:${texture.version}`}
              texture={texture}
              isSelected={textureKey(texture) === selectedKey}
              onSelect={() => onSelect(texture)}
              onOpen={() => onOpen(texture)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
