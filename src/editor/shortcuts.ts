/** Atalho de cada botao do Editor. Unico lugar para mudar; o tooltip usa o mesmo texto. */
export const SHORTCUTS = {
  pencil: "B",
  eraser: "E",
  bucket: "G",
  eyedropper: "I",
  line: "L",
  rectangle: "R",
  selection: "S",
  "move-selection": "V",
  "mirror-h": "H",
  "mirror-v": "Shift+H",
  rotate: "Shift+R",
  grid: "Shift+G",
  zoomIn: "+",
  zoomOut: "-",
  zoomFit: "0",
  brushSmaller: "[",
  brushLarger: "]",
  undo: "Ctrl+Z",
  redo: "Ctrl+Y",
  save: "Ctrl+S",
  copy: "Ctrl+C",
  cut: "Ctrl+X",
  paste: "Ctrl+V",
  selectAll: "Ctrl+A",
} as const;

export type ShortcutId = keyof typeof SHORTCUTS;

const ID_BY_COMBO = new Map<string, ShortcutId>(Object.entries(SHORTCUTS).map(([id, combo]) => [combo, id as ShortcutId]));

const LETTER = /^[a-z]$/i;

export function findShortcut(e: KeyboardEvent): ShortcutId | undefined {
  if (e.altKey) return undefined;
  const isCtrl = e.ctrlKey || e.metaKey;
  // So letras levam "Shift+": simbolos como "+" ja mudam com o Shift.
  const isLetter = LETTER.test(e.key);
  const key = isLetter ? e.key.toUpperCase() : e.key === "=" ? "+" : e.key;
  const combo = `${isCtrl ? "Ctrl+" : ""}${isLetter && e.shiftKey ? "Shift+" : ""}${key}`;
  return combo === "Ctrl+Shift+Z" ? "redo" : ID_BY_COMBO.get(combo);
}
