import { useState } from "react";
import { List } from "lucide-react";
import { useTextureOptions } from "../../hooks/useTextureOptions";
import { useTextureSize } from "../../hooks/useTextureSize";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import type { CategoryId } from "../../types/texture";
import type { TextureSize } from "../../utils/textureSize";
import { Button } from "../common/Button";
import { DialogActions } from "../common/DialogActions";
import { Modal } from "../common/Modal";
import { CategorySelect } from "./CategorySelect";
import { TextureNameInput } from "./TextureNameInput";
import { TextureNamePicker } from "./TextureNamePicker";
import { TextureSizeSelect } from "./TextureSizeSelect";

interface TextureFormDialogProps {
  projectId: string;
  title: string;
  confirmLabel: string;
  busyLabel: string;
  initialName?: string;
  initialCategory: CategoryId;
  /** Texto abaixo dos campos. */
  note?: string;
  /** Resolucao base do projeto. So para texturas novas: mostra o seletor de resolucao. */
  packResolution?: number;
  /** Se falhar, o dialogo continua aberto e mostra o erro. */
  onSubmit: (name: string, category: CategoryId, size: TextureSize) => Promise<void>;
  onClose: () => void;
}

/** Categoria + nome, livre ou da lista do Minecraft. Usado em Nova Textura, Renomear e Salvar como. */
export function TextureFormDialog({
  projectId,
  title,
  confirmLabel,
  busyLabel,
  initialName = "",
  initialCategory,
  note,
  packResolution,
  onSubmit,
  onClose,
}: TextureFormDialogProps) {
  const t = useTranslation();
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState(initialCategory);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const options = useTextureOptions(projectId, category);
  const match = options?.find((option) => option.name === name);
  const sizeState = useTextureSize(category, match, packResolution ?? 16);
  const { size } = sizeState;

  const canSubmit = name.length > 0 && size !== null && !isBusy;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsBusy(true);
    setError(null);
    try {
      await onSubmit(name, category, size);
    } catch (err) {
      setError(err);
      setIsBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} isBusy={isBusy} widthClassName="w-96">
      <div className="flex flex-col gap-3">
        <CategorySelect value={category} onChange={setCategory} disabled={isBusy} />
        <TextureNameInput autoFocus value={name} onChange={setName} onEnter={handleSubmit} disabled={isBusy} />
        <Button
          onClick={() => setIsPickerOpen((isOpen) => !isOpen)}
          disabled={isBusy || !options?.length}
          aria-expanded={isPickerOpen}
          className="justify-center"
        >
          <List size={16} />
          {t.texture.gameNamesButton}
        </Button>
        {isPickerOpen && options && (
          <TextureNamePicker
            // Outra categoria comeca com a busca vazia.
            key={category}
            options={options}
            value={name}
            onPick={(picked) => {
              setName(picked);
              setIsPickerOpen(false);
            }}
          />
        )}
        {match && <p className="text-caption text-[#4ADE80]">{t.texture.gameNameNote}</p>}
        {packResolution !== undefined && (
          <TextureSizeSelect state={sizeState} onEnter={handleSubmit} disabled={isBusy} />
        )}
        {note && <p className="text-caption text-muted">{note}</p>}
      </div>
      <DialogActions
        confirmLabel={isBusy ? busyLabel : confirmLabel}
        onConfirm={handleSubmit}
        onCancel={onClose}
        isBusy={isBusy}
        isDisabled={!canSubmit}
        error={error === null ? null : translateError(t, error)}
      />
    </Modal>
  );
}
