import { describe, expect, test } from "vitest";
import { clamp, decimalsOf, roundToStep } from "./math";

describe("clamp", () => {
  test("keeps values inside the range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe("decimalsOf", () => {
  test("counts the decimals of a step", () => {
    expect(decimalsOf(1)).toBe(0);
    expect(decimalsOf(5)).toBe(0);
    expect(decimalsOf(0.1)).toBe(1);
    expect(decimalsOf(0.01)).toBe(2);
  });
});

describe("roundToStep", () => {
  test("snaps to the step without float noise", () => {
    expect(roundToStep(0.30000000000000004, 0.1)).toBe(0.3);
    expect(roundToStep(0.17, 0.05)).toBe(0.15);
    expect(roundToStep(7, 5)).toBe(5);
  });

  test("snaps on a grid that starts at the origin", () => {
    expect(roundToStep(4, 5, 1)).toBe(6);
    expect(roundToStep(2, 5, 1)).toBe(1);
  });
});
