import { useEffect, useState } from "react";
import { listMinecraftVersions } from "../services/projectService";
import type { McVersion } from "../types/project";

let cached: McVersion[] | null = null;

/** Versoes do Minecraft, da mais nova para a mais antiga. Vazio enquanto carrega. */
export function useMinecraftVersions(): McVersion[] {
  const [versions, setVersions] = useState(cached ?? []);

  useEffect(() => {
    if (cached) return;
    let cancelled = false;
    listMinecraftVersions()
      .then((result) => {
        cached = [...result].reverse();
        if (!cancelled) setVersions(cached);
      })
      .catch((err) => console.error("Falha ao listar as versoes do Minecraft:", err));
    return () => {
      cancelled = true;
    };
  }, []);

  return versions;
}
