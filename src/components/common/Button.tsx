import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "ghostAccent" | "ghostAccentBright" | "ghostDanger" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const baseClasses =
  "h-[34px] px-4 rounded-sm text-body font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-2 whitespace-nowrap";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-accent text-canvas hover:bg-accent/90",
  secondary: "bg-panel text-ink border border-line hover:border-accent",
  // Caixa contornada na cor de destaque - acao de maior peso visual (ex. Novo Projeto)
  outline: "bg-transparent text-accent border border-accent hover:bg-accent/10",
  // Sem fundo/borda - acao secundaria discreta (ex. Abrir/Excluir Projeto)
  ghost: "bg-transparent text-muted hover:text-ink",
  // Ghost com cor propria quando ativo, mais forte com o mouse em cima
  ghostAccent: "bg-transparent text-muted enabled:text-accent/75 enabled:hover:text-accent enabled:hover:bg-accent/10",
  ghostAccentBright: "bg-transparent text-muted enabled:text-cyan-300 enabled:hover:text-cyan-200 enabled:hover:bg-accent/15",
  ghostDanger: "bg-transparent text-muted enabled:text-red-400/75 enabled:hover:text-red-400 enabled:hover:bg-red-500/10",
  // Mesmo padrao do outline, mas vermelho - acao destrutiva com contorno sempre visivel (ex. Excluir Textura)
  danger: "bg-transparent text-red-300 border border-red-500/60 hover:bg-red-500/10 hover:border-red-500",
};

/** Botao padrao, 34px de altura. */
export function Button({
  variant = "secondary",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
