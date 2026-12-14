import { describe, expect, test } from "vitest";
import { valueText } from "./valueText";

describe("valueText", () => {
  test("speaks the unit with the value", () => {
    expect(valueText("45", "°")).toBe("45 degrees");
    expect(valueText("64", "%")).toBe("64%");
    expect(valueText("128", "px")).toBe("128 px");
    expect(valueText("1.00", "×")).toBe("1.00 ×");
  });

  test("is the bare value without a unit", () => {
    expect(valueText("80")).toBe("80");
  });
});
