import type { PixelCanvas } from "../canvas/PixelCanvas";
import type { PixelDiff } from "../canvas/pixelDiff";

export interface Command {
  /** Memoria aproximada, usada para limitar o historico. */
  readonly bytes: number;
  undo(): void;
  redo(): void;
}

/** Mudanca de pixels em uma camada. Guarda so o retangulo alterado. */
export class PixelsCommand implements Command {
  readonly bytes: number;
  private readonly canvas: PixelCanvas;
  private readonly diff: PixelDiff;

  constructor(canvas: PixelCanvas, diff: PixelDiff) {
    this.canvas = canvas;
    this.diff = diff;
    this.bytes = diff.before.data.length * 2;
  }

  undo(): void {
    this.canvas.replaceRegion(this.diff.before, this.diff.x, this.diff.y);
  }

  redo(): void {
    this.canvas.replaceRegion(this.diff.after, this.diff.x, this.diff.y);
  }
}

/** Varias mudancas que contam como uma acao so. */
export class CommandGroup implements Command {
  readonly bytes: number;
  private readonly commands: Command[];

  constructor(commands: Command[]) {
    this.commands = commands;
    this.bytes = commands.reduce((sum, command) => sum + command.bytes, 0);
  }

  undo(): void {
    for (const command of this.commands.toReversed()) command.undo();
  }

  redo(): void {
    for (const command of this.commands) command.redo();
  }
}

/** Troca um valor simples (visibilidade, opacidade, lista de camadas). */
export class ValueCommand<T> implements Command {
  readonly bytes: number;
  private readonly apply: (value: T) => void;
  private readonly before: T;
  private readonly after: T;

  constructor(apply: (value: T) => void, before: T, after: T, bytes = 0) {
    this.apply = apply;
    this.before = before;
    this.after = after;
    this.bytes = bytes;
  }

  undo(): void {
    this.apply(this.before);
  }

  redo(): void {
    this.apply(this.after);
  }
}
