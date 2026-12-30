import { useEffect, useRef, type ReactNode } from "react";
import { TitleBar } from "../window/TitleBar";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Enquanto true, Esc e clique fora nao fecham. */
  isBusy?: boolean;
  /** Classe de largura do Tailwind. */
  widthClassName?: string;
}

/** Dialogo centralizado. O `<dialog>` nativo prende o foco e faz o Esc fechar so o de cima. */
export function Modal({ title, onClose, children, isBusy = false, widthClassName = "w-80" }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const close = () => {
    if (!isBusy) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      className={`m-auto max-w-[calc(100vw-2rem)] max-h-[calc(100vh-5rem)] bg-panel text-ink border border-line rounded-sm shadow-lg backdrop:bg-black/50 ${widthClassName}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // O navegador pode fechar sozinho no segundo Esc; mantem o React de acordo.
      onClose={(e) => {
        if (e.target !== e.currentTarget || e.currentTarget.open) return;
        if (isBusy) e.currentTarget.showModal();
        else onClose();
      }}
      // So fecha se o clique comecou e terminou fora: soltar fora ao selecionar texto nao conta.
      onPointerDown={(e) => {
        pressedOutsideRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressedOutsideRef.current && e.target === e.currentTarget) close();
      }}
    >
      <div className="p-panel">
        <h2 className="text-section-title text-ink mb-4">{title}</h2>
        {children}
      </div>
      {/* O dialogo trava o resto da tela; esta copia mantem a janela movel e com os botoes ativos. */}
      <TitleBar className="fixed top-0 inset-x-0" />
    </dialog>
  );
}
