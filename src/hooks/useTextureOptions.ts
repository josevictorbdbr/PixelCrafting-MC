import { useEffect, useState } from "react";
import { listTextureOptions } from "../services/textureService";
import type { CategoryId, TextureOption } from "../types/texture";

/** Nomes do Minecraft para a categoria. null enquanto carrega; sem eles, o nome livre continua valendo. */
export function useTextureOptions(projectId: string, category: CategoryId): TextureOption[] | null {
  const [result, setResult] = useState<TextureOption[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setResult(null);
    listTextureOptions(projectId, category)
      .then((options) => !cancelled && setResult(options))
      .catch((err) => console.error("Falha ao listar os nomes de textura:", err));
    return () => {
      cancelled = true;
    };
  }, [projectId, category]);

  return result;
}
