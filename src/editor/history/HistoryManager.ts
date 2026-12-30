import type { Command } from "./Command";

const MAX_ENTRIES = 100;
const MAX_BYTES = 64 * 1024 * 1024;

/** Pilha de desfazer/refazer. Uma acao nova limpa o refazer. */
export class HistoryManager {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private undoBytes = 0;

  push(command: Command): void {
    this.undoStack.push(command);
    this.undoBytes += command.bytes;
    this.redoStack = [];

    // A acao mais recente fica sempre, mesmo que sozinha passe do limite.
    while (this.undoStack.length > 1 && (this.undoStack.length > MAX_ENTRIES || this.undoBytes > MAX_BYTES)) {
      this.undoBytes -= this.undoStack.shift()?.bytes ?? 0;
    }
  }

  undo(): void {
    const command = this.undoStack.pop();
    if (!command) return;
    command.undo();
    this.undoBytes -= command.bytes;
    this.redoStack.push(command);
  }

  redo(): void {
    const command = this.redoStack.pop();
    if (!command) return;
    command.redo();
    this.undoBytes += command.bytes;
    this.undoStack.push(command);
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }
}
