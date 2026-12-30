import { describe, expect, it } from "vitest";
import { decodeLayers, encodeLayers } from "../../services/layerCodec";
import { findShortcut } from "../shortcuts";
import { MAX_LAYERS } from "../layers/LayerStack";
import { createEngine, drag, painted, RED } from "./helpers";

describe("salvamento", () => {
  it("o primeiro traco avisa a mudanca depois de entrar no historico", () => {
    const engine = createEngine();
    let seen = { dirty: false, canUndo: false };
    engine.onChange = () => {
      seen = { dirty: engine.isDirty, canUndo: engine.history.canUndo };
    };
    drag(engine, "pencil", [[0, 0]]);
    expect(seen).toEqual({ dirty: true, canUndo: true });
  });

  it("um traco feito durante o save continua pendente", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0]]);
    const { revision } = engine;
    drag(engine, "pencil", [[1, 0]]);
    engine.markSaved(revision);
    expect(engine.isDirty).toBe(true);
  });

  it("codifica e le de volta as camadas", () => {
    const engine = createEngine(4, 2);
    drag(engine, "pencil", [[3, 1]]);
    engine.stack.add("Ação");
    const target = { projectId: "p", category: "items", name: "gem" };
    const decoded = decodeLayers(encodeLayers(target, engine.toTextureData()));
    expect(decoded).toMatchObject({ width: 4, height: 2, activeLayerId: engine.stack.activeId });
    expect(decoded.layers.map((layer) => layer.name)).toEqual(["Ação", "Base"]);
    expect([...decoded.layers[1].pixels.slice(-4)]).toEqual(RED);
  });
});

describe("historico", () => {
  it("desfaz e refaz varios tracos na ordem", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0]]);
    drag(engine, "pencil", [[1, 0]]);
    engine.undo();
    expect(painted(engine)).toEqual(["0,0"]);
    engine.undo();
    engine.redo();
    engine.redo();
    expect(painted(engine)).toEqual(["0,0", "1,0"]);
  });

  it("mover e desfazer devolve os pixels e a selecao", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[1, 1]]);
    drag(engine, "selection", [[1, 1], [2, 2]]);
    const before = engine.selection;
    drag(engine, "move-selection", [[1, 1], [5, 5]]);
    const moved = engine.selection;
    engine.undo();
    expect(painted(engine)).toEqual(["1,1"]);
    expect(engine.selection).toEqual(before);
    engine.redo();
    expect(painted(engine)).toEqual(["5,5"]);
    expect(engine.selection).toEqual(moved);
  });

  it("um traco que perdeu o fim ainda pode ser desfeito", () => {
    const engine = createEngine();
    engine.pointerDown(0, 0);
    engine.finishStroke();
    engine.undo();
    expect(painted(engine)).toEqual([]);
  });

  it("arrastar a opacidade vira uma entrada so", () => {
    const engine = createEngine();
    const { active } = engine.stack;
    for (const opacity of [90, 70, 40]) engine.previewLayerOpacity(active, opacity);
    engine.stack.commitOpacity();
    engine.undo();
    expect(active.opacity).toBe(100);
    expect(engine.history.canUndo).toBe(false);
  });

  it("desfazer com a opacidade em andamento nao pula acoes", () => {
    const engine = createEngine();
    drag(engine, "pencil", [[0, 0]]);
    engine.previewLayerOpacity(engine.stack.active, 40);
    engine.undo();
    expect(engine.stack.active.opacity).toBe(100);
    expect(painted(engine)).toEqual(["0,0"]);
  });

  it("textura grande nao passa do limite de memoria", () => {
    const engine = createEngine(1024, 1024);
    for (let i = 0; i < 12; i++) {
      engine.setActiveColor([i + 1, 0, 0, 255]);
      drag(engine, "bucket", [[0, 0]]);
    }
    let steps = 0;
    while (engine.history.canUndo) {
      engine.undo();
      steps++;
    }
    expect(steps).toBe(8);
  });
});

describe("camadas", () => {
  it("excluir e desfazer devolve a camada, a ordem e a ativa", () => {
    const engine = createEngine();
    engine.stack.add("A");
    engine.stack.add("B");
    const before = engine.stack.layers.map((layer) => layer.name);
    const { activeId } = engine.stack;
    engine.stack.remove(activeId);
    engine.undo();
    expect(engine.stack.layers.map((layer) => layer.name)).toEqual(before);
    expect(engine.stack.activeId).toBe(activeId);
  });

  it("respeita o limite e nunca fica sem camada", () => {
    const engine = createEngine();
    for (let i = 0; i < 10; i++) engine.stack.add("X");
    expect(engine.stack.layers).toHaveLength(MAX_LAYERS);
    for (let i = 0; i < 10; i++) engine.stack.remove(engine.stack.activeId);
    expect(engine.stack.layers).toHaveLength(1);
  });

  it("composicao reaproveita o cache ate algo mudar", () => {
    const engine = createEngine();
    const first = engine.stack.getComposite();
    expect(engine.stack.getComposite()).toBe(first);
    drag(engine, "pencil", [[0, 0]]);
    expect(engine.stack.getComposite()).not.toBe(first);
  });
});

describe("atalhos", () => {
  const press = (key: string, modifiers = {}) =>
    findShortcut({ key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...modifiers } as KeyboardEvent);

  it("reconhece letras, Ctrl, Shift e simbolos", () => {
    expect(press("b")).toBe("pencil");
    expect(press("H", { shiftKey: true })).toBe("mirror-v");
    expect(press("z", { ctrlKey: true })).toBe("undo");
    expect(press("Z", { ctrlKey: true, shiftKey: true })).toBe("redo");
    expect(press("+", { shiftKey: true })).toBe("zoomIn");
    expect(press("s", { ctrlKey: true })).toBe("save");
    expect(press("b", { ctrlKey: true })).toBeUndefined();
  });
});
