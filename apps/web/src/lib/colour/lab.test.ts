import { describe, expect, it } from "vitest";
import { chromaFromLab, deriveLch, hueFromLab } from "./lab";

describe("lab helpers", () => {
  it("derives chroma and hue", () => {
    expect(chromaFromLab(0, 0)).toBe(0);
    expect(hueFromLab(1, 0)).toBeCloseTo(0, 5);
    expect(hueFromLab(0, 1)).toBeCloseTo(90, 5);
    const lch = deriveLch(50, 3, 4);
    expect(lch.C).toBeCloseTo(5, 5);
  });
});
