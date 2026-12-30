import type { PixelEditorEngine } from "../editor/PixelEditorEngine";
import type { SaveTarget } from "./layerCodec";
import { saveTextureLayers } from "./textureService";

const AUTOSAVE_DELAY_MS = 1500;

export type SaveStatus = "saved" | "pending" | "saving" | "error";

/** Salva uma textura aberta: sozinho depois de uma pausa, ou na hora com `flush`. */
export class TextureSaver {
  status: SaveStatus = "saved";
  error: unknown = null;

  private readonly engine: PixelEditorEngine;
  private readonly target: SaveTarget;
  private readonly onStatusChange: () => void;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<boolean> | null = null;

  constructor(engine: PixelEditorEngine, target: SaveTarget, onStatusChange: () => void) {
    this.engine = engine;
    this.target = target;
    this.onStatusChange = onStatusChange;
  }

  /** Agenda o autosave; cada edicao nova adia o anterior. */
  schedule(): void {
    this.cancel();
    if (!this.running) this.setStatus("pending");
    this.timer = setTimeout(() => void this.flush(), AUTOSAVE_DELAY_MS);
  }

  cancel(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Salva tudo o que estiver pendente. Devolve false se nao conseguiu. */
  flush(): Promise<boolean> {
    this.cancel();
    this.running ??= this.saveUntilClean().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async saveUntilClean(): Promise<boolean> {
    try {
      // Pode chegar um traco novo enquanto o anterior e gravado.
      while (this.engine.isDirty) {
        const { revision } = this.engine;
        this.setStatus("saving");
        await saveTextureLayers(this.target, this.engine.toTextureData());
        this.engine.markSaved(revision);
      }
      this.cancel();
      this.setStatus("saved");
      return true;
    } catch (err) {
      this.error = err;
      this.setStatus("error");
      return false;
    }
  }

  private setStatus(status: SaveStatus): void {
    if (status !== "error") this.error = null;
    this.status = status;
    this.onStatusChange();
  }
}
