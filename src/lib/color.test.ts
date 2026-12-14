import { describe, expect, test } from "vitest";
import { hexToHsv, hsvToHex, normalizeHex } from "./color";

describe("normalizeHex", () => {
  test("accepts short and long forms, with or without #", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex("ffcc00")).toBe("#ffcc00");
    expect(normalizeHex("  #FFCC00 ")).toBe("#ffcc00");
  });

  test("rejects anything else", () => {
    expect(normalizeHex("#ffcc0")).toBeNull();
    expect(normalizeHex("red")).toBeNull();
  });
});

describe("hsv", () => {
  test("round-trips colors", () => {
    for (const hex of [
      "#000000",
      "#ffffff",
      "#ffcc00",
      "#c6ff00",
      "#7b3fe4",
      "#111111",
      "#e5322d",
    ]) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  test("converts primaries", () => {
    expect(hexToHsv("#ff0000")).toEqual({ h: 0, s: 1, v: 1 });
    expect(hexToHsv("#00ff00").h).toBe(120);
    expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe("#0000ff");
  });
});
