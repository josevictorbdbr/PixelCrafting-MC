import { DialogActions } from "./DialogActions";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isBusy?: boolean;
  error?: string | null;
}

/** Pergunta antes de uma acao destrutiva. */
export function ConfirmDialog({ title, message, onCancel, isBusy, ...actions }: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onCancel} isBusy={isBusy} widthClassName="w-96">
      <p className="text-body text-muted wrap-anywhere">{message}</p>
      <DialogActions {...actions} onCancel={onCancel} isBusy={isBusy} isDanger />
    </Modal>
  );
}
