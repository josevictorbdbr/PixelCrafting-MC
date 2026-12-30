import { useTranslation } from "../../i18n/useTranslation";
import { Button } from "./Button";

interface DialogActionsProps {
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isBusy?: boolean;
  isDisabled?: boolean;
  isDanger?: boolean;
  /** Mensagem ja traduzida, mostrada acima dos botoes. */
  error?: string | null;
}

/** Rodape dos dialogos: erro, Cancelar e a acao principal. */
export function DialogActions({
  confirmLabel,
  onConfirm,
  onCancel,
  isBusy = false,
  isDisabled = false,
  isDanger = false,
  error,
}: DialogActionsProps) {
  const t = useTranslation();
  return (
    <>
      {error && (
        <p role="alert" className="text-caption text-red-400 mt-3">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-button-gap mt-4">
        <Button variant="secondary" onClick={onCancel} disabled={isBusy}>
          {t.common.cancel}
        </Button>
        <Button variant={isDanger ? "danger" : "primary"} onClick={onConfirm} disabled={isBusy || isDisabled}>
          {confirmLabel}
        </Button>
      </div>
    </>
  );
}
