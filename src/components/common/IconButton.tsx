import type { ButtonHTMLAttributes, ReactNode } from "react";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  /** Vira tooltip e nome acessivel. */
  label: string;
  isActive?: boolean;
  /** Classe de tamanho do Tailwind. */
  sizeClassName?: string;
}

export function IconButton({
  icon,
  label,
  isActive = false,
  sizeClassName = "size-8",
  className = "",
  ...rest
}: IconButtonProps) {
  const stateClasses = isActive
    ? "bg-accent/15 text-accent border-accent"
    : "text-muted border-transparent hover:text-ink hover:bg-line/60";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex items-center justify-center shrink-0 rounded-sm border transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${sizeClassName} ${stateClasses} ${className}`}
      {...rest}
    >
      {icon}
    </button>
  );
}
