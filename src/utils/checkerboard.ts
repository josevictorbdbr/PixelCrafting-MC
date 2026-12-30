import type { CSSProperties } from "react";

/** Fundo xadrez que indica transparencia. */
export function checkerboard(light: string, dark: string, cell: number): CSSProperties {
  return {
    backgroundImage: `repeating-conic-gradient(${dark} 0% 25%, ${light} 0% 50%)`,
    backgroundSize: `${cell * 2}px ${cell * 2}px`,
  };
}
