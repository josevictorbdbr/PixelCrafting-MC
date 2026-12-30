import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEngine, drag } from "../editor/tests/helpers";
import { TextureSaver } from "./textureSaver";
import { saveTextureLayers } from "./textureService";

vi.mock("./textureService", () => ({ saveTextureLayers: vi.fn() }));

const saveMock = vi.mocked(saveTextureLayers);
const target = { projectId: "p", category: "items", name: "gem" };

describe("TextureSaver", () => {
  beforeEach(() => saveMock.mockReset().mockResolvedValue());

  it("grava de novo o que mudou durante o save", async () => {
    const engine = createEngine();
    const saver = new TextureSaver(engine, target, () => {});
    drag(engine, "pencil", [[0, 0]]);
    saveMock.mockImplementationOnce(async () => drag(engine, "pencil", [[1, 0]]));
    expect(await saver.flush()).toBe(true);
    expect(saveMock).toHaveBeenCalledTimes(2);
    expect(engine.isDirty).toBe(false);
  });

  it("falha fica visivel, mantem o trabalho pendente e permite tentar de novo", async () => {
    const engine = createEngine();
    const saver = new TextureSaver(engine, target, () => {});
    drag(engine, "pencil", [[0, 0]]);
    saveMock.mockRejectedValueOnce({ code: "io_error" });
    expect(await saver.flush()).toBe(false);
    expect([saver.status, engine.isDirty]).toEqual(["error", true]);
    expect(await saver.flush()).toBe(true);
    expect(saver.status).toBe("saved");
  });

  it("nao grava quando nada mudou", async () => {
    await new TextureSaver(createEngine(), target, () => {}).flush();
    expect(saveMock).not.toHaveBeenCalled();
  });
});
