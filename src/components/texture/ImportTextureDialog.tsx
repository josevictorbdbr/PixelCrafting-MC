import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { FileImage, TriangleAlert, X } from "lucide-react";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { fileSizeBytes } from "../../services/textureService";
import type { CategoryId } from "../../types/texture";
import { fileName, textureNameFromPath } from "../../utils/textureName";
import { Button } from "../common/Button";
import { DialogActions } from "../common/DialogActions";
import { IconButton } from "../common/IconButton";
import { Modal } from "../common/Modal";
import { CategorySelect } from "./CategorySelect";
import { TextureNameInput } from "./TextureNameInput";

interface ImportTextureDialogProps {
  initialCategory: CategoryId;
  /** Importa um arquivo. Se falhar, ele continua na lista com o erro. */
  onImport: (path: string, category: CategoryId, name: string) => Promise<void>;
  onClose: () => void;
}

interface ImportItem {
  path: string;
  name: string;
  isHeavy: boolean;
  error: unknown;
}

/** Acima disso pede confirmacao: pixel art raramente pesa tanto. */
const HEAVY_BYTES = 2 * 1024 * 1024;

async function toImportItem(path: string): Promise<ImportItem> {
  // Sem o tamanho, segue sem o aviso.
  const bytes = await fileSizeBytes(path).catch(() => 0);
  return { path, name: textureNameFromPath(path), isHeavy: bytes > HEAVY_BYTES, error: null };
}

export function ImportTextureDialog({ initialCategory, onImport, onClose }: ImportTextureDialogProps) {
  const t = useTranslation();
  const [category, setCategory] = useState(initialCategory);
  const [items, setItems] = useState<ImportItem[]>([]);
  const [acceptsHeavy, setAcceptsHeavy] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const heavyCount = items.filter((item) => item.isHeavy).length;
  const canSubmit =
    items.length > 0 && items.every((item) => item.name) && (heavyCount === 0 || acceptsHeavy) && !isBusy;

  const handlePickFiles = async () => {
    const paths = await open({
      multiple: true,
      filters: [{ name: t.texture.pngFilterName, extensions: ["png"] }],
    });
    if (!paths) return;
    const picked = await Promise.all(paths.map(toImportItem));
    setItems((prev) => [...prev, ...picked.filter(({ path }) => !prev.some((item) => item.path === path))]);
    setAcceptsHeavy(false);
  };

  const removeItem = (path: string) => setItems((prev) => prev.filter((item) => item.path !== path));

  const updateItem = (path: string, changes: Partial<ImportItem>) =>
    setItems((prev) => prev.map((item) => (item.path === path ? { ...item, ...changes } : item)));

  const handleImport = async () => {
    if (!canSubmit) return;
    setIsBusy(true);
    let failed = 0;
    for (const { path, name } of items) {
      try {
        await onImport(path, category, name);
        removeItem(path);
      } catch (error) {
        failed++;
        updateItem(path, { error });
      }
    }
    setIsBusy(false);
    if (failed === 0) onClose();
  };

  return (
    <Modal title={t.texture.importDialogTitle} onClose={onClose} isBusy={isBusy} widthClassName="w-[28rem]">
      <div className="flex flex-col gap-3">
        <CategorySelect value={category} onChange={setCategory} disabled={isBusy} />
        <Button onClick={handlePickFiles} disabled={isBusy} className="justify-center">
          <FileImage size={16} />
          {t.texture.chooseFilesButton}
        </Button>

        {items.length > 0 && (
          <ul className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {items.map((item) => (
              <li key={item.path}>
                <div className="flex items-center gap-2">
                  <TextureNameInput
                    value={item.name}
                    onChange={(name) => updateItem(item.path, { name, error: null })}
                    disabled={isBusy}
                  />
                  <IconButton
                    icon={<X size={14} />}
                    label={t.texture.removeFileLabel(fileName(item.path))}
                    onClick={() => removeItem(item.path)}
                    disabled={isBusy}
                  />
                </div>
                {item.error !== null && (
                  <p className="text-caption text-red-400 mt-1">{translateError(t, item.error)}</p>
                )}
              </li>
            ))}
          </ul>
        )}

        {heavyCount > 0 && (
          <div className="flex flex-col gap-2 p-3 rounded-sm border border-yellow-500/40 bg-yellow-500/10 text-caption">
            <p className="flex items-start gap-2 text-yellow-100">
              <TriangleAlert size={16} className="text-yellow-400 shrink-0" />
              {t.texture.heavyFilesWarning(heavyCount)}
            </p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptsHeavy}
                onChange={(e) => setAcceptsHeavy(e.target.checked)}
                disabled={isBusy}
              />
              {t.texture.oversizeAcknowledge}
            </label>
          </div>
        )}
      </div>
      <DialogActions
        confirmLabel={isBusy ? t.texture.importing : t.main.importButton}
        onConfirm={handleImport}
        onCancel={onClose}
        isBusy={isBusy}
        isDisabled={!canSubmit}
      />
    </Modal>
  );
}
