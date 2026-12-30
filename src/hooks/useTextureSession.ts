import { useCallback, useEffect, useRef, useState } from "react";
import { PixelEditorEngine } from "../editor/PixelEditorEngine";
import type { SaveTarget } from "../services/layerCodec";
import { TextureSaver } from "../services/textureSaver";
import { loadTextureLayers, resizeTexture, saveTextureLayersAs } from "../services/textureService";
import type { CategoryId, TextureSummary } from "../types/texture";

export interface TextureSession {
  engine: PixelEditorEngine;
  saver: TextureSaver;
}

/** Carrega, salva e recarrega a textura aberta no Editor. */
export function useTextureSession(projectId: string, category: CategoryId, name: string) {
  const [session, setSession] = useState<TextureSession | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [, setTick] = useState(0);
  const sessionRef = useRef<TextureSession | null>(null);

  const load = useCallback(async (target: SaveTarget): Promise<TextureSession> => {
    const rerender = () => setTick((tick) => tick + 1);
    const engine = new PixelEditorEngine(await loadTextureLayers(target));
    const saver = new TextureSaver(engine, target, rerender);
    let lastRevision = engine.revision;
    engine.onChange = () => {
      if (engine.revision !== lastRevision) {
        lastRevision = engine.revision;
        saver.schedule();
      }
      rerender();
    };
    return { engine, saver };
  }, []);

  const show = useCallback((next: TextureSession | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    load({ projectId, category, name })
      .then((loaded) => !cancelled && show(loaded))
      .catch((err) => !cancelled && setLoadError(err));

    return () => {
      cancelled = true;
      // Quem sai pela tela ja salvou antes; isto cobre os outros caminhos.
      void sessionRef.current?.saver.flush();
      show(null);
    };
  }, [projectId, category, name, load, show]);

  /** O backend redimensiona o arquivo, entao grava antes e recarrega depois. */
  const resize = async (width: number, height: number): Promise<void> => {
    const current = sessionRef.current;
    if (!current) return;
    if (!(await current.saver.flush())) throw current.saver.error;
    const target = { projectId, category, name };
    await resizeTexture(target, width, height);
    show(await load(target));
  };

  /** Grava em uma textura nova. A original fica como estava no ultimo save. */
  const saveAs = async (newName: string, newCategory: CategoryId): Promise<TextureSummary | null> => {
    const current = sessionRef.current;
    if (!current) return null;
    const { engine, saver } = current;
    const { revision } = engine;
    const created = await saveTextureLayersAs(
      { projectId, category: newCategory, name: newName },
      engine.toTextureData(),
    );
    saver.cancel();
    engine.markSaved(revision);
    return created;
  };

  return { session, loadError, resize, saveAs };
}
