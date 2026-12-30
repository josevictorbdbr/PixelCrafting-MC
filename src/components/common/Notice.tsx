import { X } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";

interface NoticeProps {
  message: string;
  tone?: "error" | "warning";
  onDismiss?: () => void;
  action?: { label: string; onClick: () => void };
}

const toneClasses = {
  error: "bg-red-500/10 text-red-300 border-red-500/40",
  warning: "bg-yellow-500/10 text-yellow-100 border-yellow-500/40",
};

/** Faixa de aviso que nao esconde o resto da tela. */
export function Notice({ message, tone = "error", onDismiss, action }: NoticeProps) {
  const t = useTranslation();
  return (
    <div role="alert" className={`flex items-center gap-3 px-panel py-2 border-b text-caption shrink-0 ${toneClasses[tone]}`}>
      <p className="flex-1 min-w-0 wrap-anywhere">{message}</p>
      {action && (
        <button type="button" onClick={action.onClick} className="underline shrink-0 cursor-pointer">
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label={t.common.close} className="shrink-0 cursor-pointer">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
