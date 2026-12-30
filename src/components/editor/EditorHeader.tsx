import { ArrowLeft } from "lucide-react";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { SHORTCUTS } from "../../editor/shortcuts";
import { useTranslation } from "../../i18n/useTranslation";
import type { SaveStatus } from "../../services/textureSaver";
import type { TextureSummary } from "../../types/texture";
import { Button } from "../common/Button";
import { IconButton } from "../common/IconButton";

interface EditorHeaderProps {
  texture: TextureSummary;
  /** null enquanto a textura carrega. */
  engine: PixelEditorEngine | null;
  saveStatus: SaveStatus;
  onBack: () => void;
  onSave: () => void;
  onSaveAs: () => void;
}

export function EditorHeader({ texture, engine, saveStatus, onBack, onSave, onSaveAs }: EditorHeaderProps) {
  const t = useTranslation();
  return (
    <header className="flex items-center justify-between gap-4 px-panel h-12 border-b border-line shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <IconButton icon={<ArrowLeft size={18} />} label={t.editor.backToTextures} onClick={onBack} />
        <h1 className="text-section-title text-ink truncate">{texture.name}</h1>
        <span className="text-caption text-muted shrink-0">{t.categories[texture.category]}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span
          role="status"
          className={`text-caption mr-1 ${saveStatus === "error" ? "text-red-400" : "text-muted"}`}
        >
          {engine && t.editor.saveStatus[saveStatus]}
        </span>
        <Button onClick={onSaveAs} disabled={!engine}>
          {t.editor.saveAsButton}
        </Button>
        <Button variant="primary" onClick={onSave} disabled={!engine || saveStatus === "saving"} title={SHORTCUTS.save}>
          {t.common.save}
        </Button>
      </div>
    </header>
  );
}
