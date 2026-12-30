import type { ReactNode } from "react";

interface WindowButtonProps {
  label: string;
  onClick: () => void;
  /** Fica vermelho com o mouse em cima, como o fechar do Windows. */
  isDanger?: boolean;
  children: ReactNode;
}

/** Fora do Tab, como os botoes da janela do sistema. */
export function WindowButton({ label, onClick, isDanger = false, children }: WindowButtonProps) {
  const hoverClasses = isDanger ? "hover:bg-red-600 hover:text-white" : "hover:bg-line hover:text-ink";
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`w-11 h-full flex items-center justify-center text-muted transition-colors ${hoverClasses}`}
    >
      {children}
    </button>
  );
}
