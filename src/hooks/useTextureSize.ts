import { useState } from "react";
import type { CategoryId } from "../types/texture";
import { defaultSize, parseSide, scaleToPack, sizeChoices, sizeLabel, type TextureSize } from "../utils/textureSize";

const MIN_SIDE = 1;

interface Picked {
  category: CategoryId;
  /** Texto de uma das opcoes, ou null para largura e altura digitadas. */
  label: string | null;
  width: string;
  height: string;
}

/**
 * Resolucao de uma textura nova. Comeca no tamanho do jogo ajustado ao projeto e
 * volta para ele quando a escolha deixa de valer para o nome ou a categoria.
 */
export function useTextureSize(category: CategoryId, gameSize: TextureSize | undefined, packResolution: number) {
  const [picked, setPicked] = useState<Picked | null>(null);

  const base = gameSize ?? defaultSize(category);
  const initial = scaleToPack(base, packResolution);
  const choices = sizeChoices(base, gameSize !== undefined);

  const current = picked?.category === category ? picked : null;
  const isCustom = current?.label === null;
  const width = isCustom ? parseSide(current.width, MIN_SIDE) : null;
  const height = isCustom ? parseSide(current.height, MIN_SIDE) : null;
  const typed = width !== null && height !== null ? { width, height } : null;
  const chosen = choices.find((choice) => sizeLabel(choice) === current?.label) ?? initial;

  return {
    choices,
    isCustom,
    /** null enquanto o que foi digitado nao for valido. */
    size: isCustom ? typed : chosen,
    customWidth: current?.width ?? "",
    customHeight: current?.height ?? "",
    minSide: MIN_SIDE,
    pick: (label: string) => setPicked({ category, label, width: "", height: "" }),
    setCustom: (nextWidth: string, nextHeight: string) =>
      setPicked({ category, label: null, width: nextWidth, height: nextHeight }),
  };
}

export type TextureSizeState = ReturnType<typeof useTextureSize>;
