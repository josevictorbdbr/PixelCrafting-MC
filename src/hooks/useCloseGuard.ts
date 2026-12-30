import { useEffect, useRef } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

/** Roda `beforeClose` antes de a janela fechar. Se devolver false, ela continua aberta. */
export function useCloseGuard(beforeClose: () => Promise<boolean>): void {
  const beforeCloseRef = useRef(beforeClose);
  useEffect(() => {
    beforeCloseRef.current = beforeClose;
  });

  useEffect(() => {
    const unlisten = getCurrentWindow().onCloseRequested(async (event) => {
      if (!(await beforeCloseRef.current())) event.preventDefault();
    });
    return () => {
      void unlisten.then((stop) => stop());
    };
  }, []);
}
