import { useEffect, useRef } from "react";
import { findShortcut, type ShortcutId } from "../editor/shortcuts";

interface EditorKeyHandlers {
  onShortcut: (id: ShortcutId) => void;
  onDelete: () => void;
  onEscape: () => void;
}

/** Controle deslizante e caixa de marcar nao recebem texto: os atalhos continuam valendo neles. */
const TEXT_FIELDS = 'input:not([type="range"], [type="checkbox"]), textarea, select';

function isTyping(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(TEXT_FIELDS) !== null;
}

/** Teclado do Editor. Fica quieto enquanto o usuario digita ou ha um dialogo aberto. */
export function useEditorShortcuts(handlers: EditorKeyHandlers): void {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target) || document.querySelector("dialog[open]")) return;
      const { onShortcut, onDelete, onEscape } = handlersRef.current;

      if (e.key === "Escape") onEscape();
      else if (e.key === "Delete" || e.key === "Backspace") onDelete();
      else {
        const id = findShortcut(e);
        if (!id) return;
        onShortcut(id);
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
