import { Download, Pencil, Plus, TextCursor, Trash2, Upload } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import type { TextureSummary } from "../../types/texture";
import { Button } from "../common/Button";

interface TextureActionBarProps {
  selected: TextureSummary | null;
  onCreate: () => void;
  onImport: () => void;
  onEdit: () => void;
  onRename: () => void;
  onExport: () => void;
  onDelete: () => void;
}

/** Criar e importar a esquerda; acoes da textura selecionada a direita. */
export function TextureActionBar({
  selected,
  onCreate,
  onImport,
  onEdit,
  onRename,
  onExport,
  onDelete,
}: TextureActionBarProps) {
  const t = useTranslation();
  const isDisabled = !selected;

  return (
    <div className="flex items-center justify-between gap-4 px-panel h-13 border-b border-line shrink-0">
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" onClick={onCreate}>
          <Plus size={16} />
          {t.main.newTextureButton}
        </Button>
        <Button onClick={onImport}>
          <Download size={16} />
          {t.main.importButton}
        </Button>
      </div>

      <div className="flex items-center gap-1 min-w-0">
        <span className="text-caption text-muted truncate mr-2">{selected?.name}</span>
        <Button variant="ghostAccentBright" className="px-2.5" onClick={onEdit} disabled={isDisabled}>
          <Pencil size={16} />
          {t.texture.editButton}
        </Button>
        <Button variant="ghostAccent" className="px-2.5" onClick={onRename} disabled={isDisabled}>
          <TextCursor size={16} />
          {t.texture.renameButton}
        </Button>
        <Button variant="ghostAccent" className="px-2.5" onClick={onExport} disabled={isDisabled}>
          <Upload size={16} />
          {t.texture.exportTextureButton}
        </Button>
        <Button variant="ghostDanger" className="px-2.5" onClick={onDelete} disabled={isDisabled}>
          <Trash2 size={16} />
          {t.common.delete}
        </Button>
      </div>
    </div>
  );
}
