import { useTranslation } from "../../i18n/useTranslation";
import { checkerboard } from "../../utils/checkerboard";
import { hexWithAlpha } from "../../utils/color";

interface ColorButtonProps {
  hex: string;
  alpha: number;
  onClick: () => void;
}

const BACKGROUND = checkerboard("#8a8a8a", "#5a5a5a", 4);

/** Cor ativa; o clique abre o seletor. */
export function ColorButton({ hex, alpha, onClick }: ColorButtonProps) {
  const t = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      title={t.editor.selectColorAriaLabel}
      aria-label={t.editor.selectColorAriaLabel}
      className="flex items-center gap-2 h-8 pr-2 rounded-sm text-caption text-muted hover:text-ink cursor-pointer shrink-0"
    >
      <span className="size-8 border border-line overflow-hidden" style={BACKGROUND}>
        <span className="block size-full" style={{ backgroundColor: hexWithAlpha(hex, alpha) }} />
      </span>
      <span className="uppercase tabular-nums w-14 text-left">{hex}</span>
    </button>
  );
}
