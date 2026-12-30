import { Grid3x3, Maximize, Minus, Plus } from "lucide-react";
import { SHORTCUTS } from "../../editor/shortcuts";
import { useTranslation } from "../../i18n/useTranslation";
import { useEditorStore } from "../../store/useEditorStore";
import { IconButton } from "../common/IconButton";

interface ZoomControlProps {
  width: number;
  height: number;
  onFit: () => void;
}

/** Barra de baixo: zoom, grade e resolucao da textura. */
export function ZoomControl({ width, height, onFit }: ZoomControlProps) {
  const t = useTranslation();
  const zoom = useEditorStore((s) => s.zoom);
  const showGrid = useEditorStore((s) => s.showGrid);
  const zoomIn = useEditorStore((s) => s.zoomIn);
  const zoomOut = useEditorStore((s) => s.zoomOut);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);

  return (
    <div className="flex items-center gap-1 px-3 h-10 border-t border-line shrink-0 text-caption text-muted">
      <IconButton
        sizeClassName="size-7"
        icon={<Minus size={14} />}
        label={`${t.editor.zoomOutAriaLabel} (${SHORTCUTS.zoomOut})`}
        onClick={zoomOut}
      />
      <span className="w-14 text-center tabular-nums">{zoom}%</span>
      <IconButton
        sizeClassName="size-7"
        icon={<Plus size={14} />}
        label={`${t.editor.zoomInAriaLabel} (${SHORTCUTS.zoomIn})`}
        onClick={zoomIn}
      />
      <IconButton
        sizeClassName="size-7"
        icon={<Maximize size={14} />}
        label={`${t.editor.zoomFit} (${SHORTCUTS.zoomFit})`}
        onClick={onFit}
      />
      <IconButton
        sizeClassName="size-7"
        icon={<Grid3x3 size={14} />}
        label={`${t.editor.toggleGrid} (${SHORTCUTS.grid})`}
        isActive={showGrid}
        aria-pressed={showGrid}
        onClick={toggleGrid}
      />
      <span className="ml-auto tabular-nums">
        {width}x{height}
      </span>
    </div>
  );
}
