import { useState } from "react";
import { Check, Search } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import type { TextureOption } from "../../types/texture";
import { TextInput } from "../common/TextInput";

interface TextureNamePickerProps {
  options: TextureOption[];
  /** Nome atual, destacado na lista. */
  value: string;
  onPick: (name: string) => void;
}

/** Lista com busca dos nomes de textura do Minecraft. */
export function TextureNamePicker({ options, value, onPick }: TextureNamePickerProps) {
  const t = useTranslation();
  const [query, setQuery] = useState("");

  // "diamond sword" acha diamond_sword: cada palavra pode estar em qualquer parte.
  const words = query.toLowerCase().split(/[\s_/]+/).filter(Boolean);
  const visible = options.filter(({ name }) => words.every((word) => name.includes(word)));

  return (
    <div className="border border-line rounded-sm bg-canvas">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        <TextInput
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onEnter={() => visible.length > 0 && onPick(visible[0].name)}
          placeholder={t.texture.searchNamesPlaceholder(options.length)}
          aria-label={t.texture.searchNamesPlaceholder(options.length)}
          className="pl-9 border-transparent"
        />
      </div>
      <ul className="h-52 overflow-y-auto border-t border-line">
        {visible.map(({ name, width, height, exists }) => (
          <li key={name} className="[content-visibility:auto] [contain-intrinsic-size:auto_28px]">
            <button
              type="button"
              onClick={() => onPick(name)}
              title={exists ? t.texture.nameInUse : name}
              className={`w-full h-7 px-3 flex items-center gap-2 text-caption text-left cursor-pointer outline-none hover:bg-panel focus-visible:bg-panel ${
                name === value ? "text-accent" : exists ? "text-muted" : "text-ink"
              }`}
            >
              <span className="flex-1 truncate">{name}</span>
              {exists && <Check size={14} className="shrink-0" />}
              <span className="text-muted tabular-nums shrink-0">
                {width}x{height}
              </span>
            </button>
          </li>
        ))}
        {visible.length === 0 && <li className="p-3 text-caption text-muted">{t.main.noResultsFor(query)}</li>}
      </ul>
    </div>
  );
}
