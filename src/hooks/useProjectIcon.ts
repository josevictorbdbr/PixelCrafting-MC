import { useEffect, useState } from "react";
import { readProjectIcon } from "../services/projectService";

/** URL do icone de um projeto, ou null se ele nao tiver. `refreshKey` forca uma nova leitura. */
export function useProjectIcon(projectId: string, refreshKey = 0): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    readProjectIcon(projectId)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = blob && URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch((err) => console.error("Falha ao ler o icone do projeto:", err));

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, refreshKey]);

  return url;
}
