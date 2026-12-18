import { describe, expect, it } from "vitest";
import { fmt, rgbCss } from "@/lib/visualization/regions";

describe("visualization helpers", () => {
  it("formats finite numbers and blanks non-finite", () => {
    expect(fmt(12.3456)).toBe("12.35");
    expect(fmt(Number.NaN)).toBe("—");
    expect(fmt(undefined)).toBe("—");
  });

  it("builds css rgb from channel arrays", () => {
    expect(rgbCss([12.2, 200.8, 3])).toBe("rgb(12, 201, 3)");
    expect(rgbCss(undefined)).toBe("#ccc");
  });
});
