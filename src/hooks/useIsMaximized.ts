import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

/** Acompanha a janela, inclusive quando ela muda pelo atalho do sistema ou arrastando. */
export function useIsMaximized(): boolean {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const appWindow = getCurrentWindow();
    const refresh = () => void appWindow.isMaximized().then(setIsMaximized);
    refresh();
    const unlisten = appWindow.onResized(refresh);
    return () => {
      void unlisten.then((stop) => stop());
    };
  }, []);

  return isMaximized;
}
