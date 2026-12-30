import { ClipboardPaste, Copy, Eraser } from "lucide-react";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { SHORTCUTS } from "../../editor/shortcuts";
import { BRUSH_SIZE_TOOL_IDS } from "../../editor/tools/Tool";
import { useTranslation } from "../../i18n/useTranslation";
import { useEditorStore } from "../../store/useEditorStore";
import { IconButton } from "../common/IconButton";
import { ColorButton } from "./ColorButton";

interface ToolOptionsBarProps {
  engine: PixelEditorEngine;
  onOpenColorPicker: () => void;
  onPaste: () => void;
}

/** Faixa acima do canvas: cor ativa e opcoes da ferramenta escolhida. */
export function ToolOptionsBar({ engine, onOpenColorPicker, onPaste }: ToolOptionsBarProps) {
  const t = useTranslation();
  const activeTool = useEditorStore((s) => s.activeTool);
  const activeColor = useEditorStore((s) => s.activeColor);
  const activeAlpha = useEditorStore((s) => s.activeAlpha);
  const { brushSize, fillMode, filledRectangle } = engine.options;

  const isSelectionTool = activeTool === "selection" || activeTool === "move-selection";

  return (
    <div className="flex items-center gap-4 px-3 h-11 border-b border-line shrink-0 text-caption text-muted">
      <ColorButton hex={activeColor} alpha={activeAlpha} onClick={onOpenColorPicker} />
      <span className="w-px h-6 bg-line shrink-0" />

      {BRUSH_SIZE_TOOL_IDS.has(activeTool) && (
        <label className="flex items-center gap-2">
          {t.editor.tools.brushSize}
          <input
            type="range"
            min={1}
            max={engine.maxBrushSize}
            value={brushSize}
            onChange={(e) => engine.setOptions({ brushSize: Number(e.target.value) })}
            className="w-28 accent-accent cursor-pointer"
          />
          <span className="w-9 tabular-nums text-ink">{brushSize}px</span>
        </label>
      )}
      {activeTool === "rectangle" && (
        <OptionCheckbox
          label={t.editor.tools.filledRectangle}
          isChecked={filledRectangle}
          onChange={(checked) => engine.setOptions({ filledRectangle: checked })}
        />
      )}
      {activeTool === "bucket" && (
        <OptionCheckbox
          label={t.editor.tools.bucketAffectAll}
          isChecked={fillMode === "global"}
          onChange={(checked) => engine.setOptions({ fillMode: checked ? "global" : "contiguous" })}
        />
      )}
      {activeTool === "eyedropper" && <span className="truncate">{t.editor.eyedropperHint}</span>}
      {isSelectionTool && (
        <>
          <div className="flex items-center gap-1 shrink-0">
            <IconButton
              icon={<Copy size={15} />}
              label={`${t.editor.copy} (${SHORTCUTS.copy})`}
              disabled={!engine.selection}
              onClick={() => engine.copy()}
            />
            <IconButton
              icon={<ClipboardPaste size={15} />}
              label={`${t.editor.paste} (${SHORTCUTS.paste})`}
              disabled={!engine.canPaste}
              onClick={onPaste}
            />
            <IconButton
              icon={<Eraser size={15} />}
              label={`${t.editor.clearSelection} (Delete)`}
              disabled={!engine.selection}
              onClick={() => engine.clearSelectedPixels()}
            />
          </div>
          <span className="truncate">{engine.selection ? t.editor.selectionHint : t.editor.noSelectionHint}</span>
        </>
      )}
    </div>
  );
}

interface OptionCheckboxProps {
  label: string;
  isChecked: boolean;
  onChange: (checked: boolean) => void;
}

function OptionCheckbox({ label, isChecked, onChange }: OptionCheckboxProps) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input
        type="checkbox"
        checked={isChecked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-accent"
      />
      {label}
    </label>
  );
}
