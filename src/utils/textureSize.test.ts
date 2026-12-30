import { describe, expect, it } from "vitest";
import { defaultSize, scaleToPack, sizeChoices, sizeLabel } from "./textureSize";

const labels = (width: number, height: number, isGameTexture: boolean) =>
  sizeChoices({ width, height }, isGameTexture).map(sizeLabel);

describe("resolucao de texturas novas", () => {
  it("armadura e GUI tem padrao proprio", () => {
    expect(sizeLabel(defaultSize("armor"))).toBe("64x32");
    expect(sizeLabel(defaultSize("gui"))).toBe("256x256");
    expect(sizeLabel(defaultSize("blocks"))).toBe("16x16");
  });

  it("acompanha a resolucao do projeto ate 1024", () => {
    expect(sizeLabel(scaleToPack({ width: 64, height: 32 }, 32))).toBe("128x64");
    expect(sizeLabel(scaleToPack({ width: 256, height: 256 }, 128))).toBe("1024x1024");
  });

  it("mantem a proporcao das texturas do jogo", () => {
    expect(labels(64, 32, true)).toEqual(["64x32", "128x64", "256x128", "512x256"]);
    expect(labels(9, 9, true)).toEqual(["9x9", "18x18", "36x36", "72x72"]);
    expect(labels(256, 256, true)).toEqual(["256x256", "512x512", "1024x1024"]);
  });

  it("nome proprio quadrado aceita qualquer quadrado", () => {
    expect(labels(256, 256, false)).toContain("16x16");
  });
});
