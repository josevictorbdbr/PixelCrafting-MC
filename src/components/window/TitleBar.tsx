import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Square, X } from "lucide-react";
import { version } from "../../../package.json";
import appIcon from "../../../src-tauri/icons/32x32.png";
import { useIsMaximized } from "../../hooks/useIsMaximized";
import { useTranslation } from "../../i18n/useTranslation";
import { WindowButton } from "./WindowButton";

/** Barra da janela no lugar da do sistema. Arrastar move, dois cliques maximizam. */
export function TitleBar({ className = "" }: { className?: string }) {
  const t = useTranslation();
  const isMaximized = useIsMaximized();
  const appWindow = getCurrentWindow();

  return (
    <div
      data-tauri-drag-region="deep"
      className={`h-8 shrink-0 flex items-center justify-between bg-canvas border-b border-line select-none ${className}`}
    >
      <div className="flex items-center gap-2 pl-3 text-caption text-muted">
        <img src={appIcon} alt="" draggable={false} className="size-4" />
        <span>Pixel Crafting MC v{version}</span>
      </div>

      <div className="flex h-full">
        <WindowButton label={t.window.minimize} onClick={() => void appWindow.minimize()}>
          <Minus size={14} />
        </WindowButton>
        <WindowButton
          label={isMaximized ? t.window.restore : t.window.maximize}
          onClick={() => void appWindow.toggleMaximize()}
        >
          {isMaximized ? <Copy size={12} className="-scale-x-100" /> : <Square size={12} />}
        </WindowButton>
        <WindowButton label={t.common.close} isDanger onClick={() => void appWindow.close()}>
          <X size={15} />
        </WindowButton>
      </div>
    </div>
  );
}
