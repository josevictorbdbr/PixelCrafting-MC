import { useState } from "react";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { MAX_TEXTURE_SIZE, parseSide } from "../../utils/textureSize";
import { DialogActions } from "../common/DialogActions";
import { Modal } from "../common/Modal";
import { SizeFields } from "../texture/SizeFields";

const MIN_RESOLUTION = 16;

interface ResizeTextureDialogProps {
  initialWidth: number;
  initialHeight: number;
  /** Se falhar, o dialogo continua aberto e mostra o erro. */
  onSubmit: (width: number, height: number) => Promise<void>;
  onClose: () => void;
}

export function ResizeTextureDialog({ initialWidth, initialHeight, onSubmit, onClose }: ResizeTextureDialogProps) {
  const t = useTranslation();
  const [widthText, setWidthText] = useState(String(initialWidth));
  const [heightText, setHeightText] = useState(String(initialHeight));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const width = parseSide(widthText, MIN_RESOLUTION);
  const height = parseSide(heightText, MIN_RESOLUTION);
  const isUnchanged = width === initialWidth && height === initialHeight;
  const isValid = width !== null && height !== null;
  const crops = isValid && (width < initialWidth || height < initialHeight);
  const canSubmit = isValid && !isUnchanged && !isBusy;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsBusy(true);
    setError(null);
    try {
      await onSubmit(width, height);
    } catch (err) {
      setError(err);
      setIsBusy(false);
    }
  };

  return (
    <Modal title={t.editor.resizeDialogTitle} onClose={onClose} isBusy={isBusy}>
      <SizeFields
        width={widthText}
        height={heightText}
        min={MIN_RESOLUTION}
        onChange={(nextWidth, nextHeight) => {
          setWidthText(nextWidth);
          setHeightText(nextHeight);
        }}
        onEnter={handleSubmit}
        disabled={isBusy}
      />
      <p className="text-caption text-muted mt-3">{t.editor.resizeNote(MIN_RESOLUTION, MAX_TEXTURE_SIZE)}</p>
      {!isUnchanged && isValid && (
        <p className="text-caption text-yellow-100 mt-2">
          {crops && `${t.editor.resizeCropWarning} `}
          {t.editor.resizeHistoryWarning}
        </p>
      )}
      <DialogActions
        confirmLabel={isBusy ? t.editor.resizing : t.editor.resizeButton}
        onConfirm={handleSubmit}
        onCancel={onClose}
        isBusy={isBusy}
        isDisabled={!canSubmit}
        error={error === null ? null : translateError(t, error)}
      />
    </Modal>
  );
}
