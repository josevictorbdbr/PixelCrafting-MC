import { describe, expect, it, vi } from "vitest";
import { TRANSPARENT } from "../canvas/PixelCanvas";
import { BLUE, createEngine, drag, painted, RED } from "./helpers";

describe("desenho", () => {
  it("lapis nao deixa falhas em movimento rapido", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0], [15, 0]]);
    expect(painted(engine)).toHaveLength(16);
  });

  it("botao direito apaga e nao mexe na cor ativa", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0], [3, 0]]);
    drag(engine, "pencil", [[1, 0], [2, 0]], true);
    expect(painted(engine)).toEqual(["0,0", "3,0"]);
    expect(engine.activeColor).toEqual(RED);
  });

  it("retangulo: contorno, preenchido e espessura", () => {
    const engine = createEngine();
    drag(engine, "rectangle", [[6, 6], [2, 2]]);
    expect(painted(engine)).toHaveLength(16);
    engine.undo();
    engine.setOptions({ filledRectangle: true });
    drag(engine, "rectangle", [[2, 2], [6, 6]]);
    expect(painted(engine)).toHaveLength(25);
    engine.undo();
    engine.setOptions({ filledRectangle: false, brushSize: 2 });
    drag(engine, "rectangle", [[0, 0], [5, 5]]);
    expect(painted(engine)).toHaveLength(36 - 4);
  });

  it("linha usa o tamanho do pincel", () => {
    const engine = createEngine();
    engine.setOptions({ brushSize: 3 });
    drag(engine, "line", [[1, 5], [10, 5]]);
    expect(painted(engine)).toHaveLength(12 * 3);
  });

  it("balde respeita a area ligada e o modo global", () => {
    const engine = createEngine(4, 1);
    drag(engine, "pencil", [[1, 0]]);
    engine.setActiveColor(BLUE);
    drag(engine, "bucket", [[3, 0]]);
    expect(engine.stack.active.canvas.getPixel(0, 0)).toEqual(TRANSPARENT);
    engine.undo();
    engine.setOptions({ fillMode: "global" });
    drag(engine, "bucket", [[3, 0]]);
    expect(engine.stack.active.canvas.getPixel(0, 0)).toEqual(BLUE);
  });

  it("conta-gotas le a cor visivel e ignora pixel vazio", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0]]);
    engine.stack.add("Camada");
    const onPick = vi.fn();
    engine.onColorPicked = onPick;
    drag(engine, "eyedropper", [[5, 5]]);
    expect(onPick).not.toHaveBeenCalled();
    drag(engine, "eyedropper", [[0, 0]]);
    expect(onPick).toHaveBeenCalledWith(RED);
  });

  it("traco cancelado volta ao que era", () => {
    const engine = createEngine();
    engine.pointerDown(1, 1);
    engine.pointerMove(5, 5);
    engine.cancelStroke();
    expect(painted(engine)).toEqual([]);
    expect(engine.isDirty).toBe(false);
  });
});

describe("selecao", () => {
  it("fica dentro da textura e sai com um clique", () => {
    const engine = createEngine();
    drag(engine, "selection", [[12, 12], [40, 40]]);
    expect(engine.selection).toEqual({ x0: 12, y0: 12, x1: 15, y1: 15 });
    drag(engine, "selection", [[3, 3]]);
    expect(engine.selection).toBeNull();
  });

  it("espelhar com selecao na borda so mexe nela", () => {
    const engine = createEngine(4, 2);
    drag(engine, "pencil", [[2, 0]]);
    drag(engine, "selection", [[2, 0], [9, 0]]);
    engine.applyInstantTool("mirror-h");
    expect(painted(engine)).toEqual(["3,0"]);
  });

  it("mover nao apaga o que esta sob a parte vazia, nem leva o que ficou embaixo", () => {
    const engine = createEngine(8, 1);
    drag(engine, "pencil", [[0, 0]]);
    engine.setActiveColor(BLUE);
    drag(engine, "pencil", [[4, 0], [5, 0]]);
    drag(engine, "selection", [[0, 0], [1, 0]]);
    drag(engine, "move-selection", [[0, 0], [4, 0]]);
    const { canvas } = engine.stack.active;
    expect([canvas.getPixel(4, 0), canvas.getPixel(5, 0)]).toEqual([RED, BLUE]);
    drag(engine, "move-selection", [[4, 0], [6, 0]]);
    expect([canvas.getPixel(4, 0), canvas.getPixel(6, 0)]).toEqual([BLUE, RED]);
    engine.undo();
    engine.undo();
    expect(painted(engine)).toEqual(["0,0", "4,0", "5,0"]);
  });

  it("clicar com Mover sem arrastar nao altera nada", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0]]);
    drag(engine, "selection", [[0, 0], [2, 2]]);
    const { revision } = engine;
    drag(engine, "move-selection", [[1, 1]]);
    expect(engine.revision).toBe(revision);
    expect(painted(engine)).toEqual(["0,0"]);
  });

  it("copiar, colar e mover duplica o desenho", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0], [1, 0]]);
    drag(engine, "selection", [[0, 0], [1, 1]]);
    engine.copy();
    engine.setActiveTool("move-selection");
    engine.paste();
    drag(engine, "move-selection", [[0, 0], [5, 5]]);
    expect(painted(engine)).toEqual(["0,0", "1,0", "5,5", "6,5"]);
  });

  it("cola em uma textura menor sem estourar", () => {
    const big = createEngine(32, 32);
    drag(big, "pencil", [[31, 31]]);
    big.copy();
    const small = createEngine(16, 16);
    small.paste();
    expect(small.selection).toEqual({ x0: 0, y0: 0, x1: 15, y1: 15 });
  });

  it("recortar pode ser desfeito", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0]]);
    drag(engine, "selection", [[0, 0], [2, 2]]);
    engine.cut();
    expect(painted(engine)).toEqual([]);
    engine.undo();
    expect(painted(engine)).toEqual(["0,0"]);
  });

  it("rotacionar recusa area nao quadrada", () => {
    const engine = createEngine(4, 2);
    const onReject = vi.fn();
    engine.onActionRejected = onReject;
    engine.applyInstantTool("rotate");
    expect(onReject).toHaveBeenCalledWith("rotate_requires_square_region");
    expect(engine.history.canUndo).toBe(false);
  });
});
