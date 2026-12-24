import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { SegmentedControl } from "./SegmentedControl";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("./SegmentedControl.css");
const theme = read("../styles/theme.css");

const options = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

describe("SegmentedControl", () => {
  test("passes aria-describedby to every segment, with a label or alone", () => {
    const described = () =>
      screen.getAllByRole("radio").map((radio) => radio.getAttribute("aria-describedby"));
    const props = { options, value: "dark", onChange: () => {}, "aria-describedby": "hint" };
    const { rerender } = render(<SegmentedControl label="Theme" {...props} />);
    expect(described()).toEqual(["hint", "hint"]);
    rerender(<SegmentedControl ariaLabel="Theme" {...props} />);
    expect(described()).toEqual(["hint", "hint"]);
  });

  test("edges the chosen segment inside its box, from one token", () => {
    const rule = css.slice(css.indexOf(".uk-segmented__option[data-checked] {"));
    expect(rule.slice(0, rule.indexOf("}"))).toContain(
      "box-shadow: inset 0 0 0 1px var(--color-chosen-edge);",
    );
  });

  test("the edge shows in dark only", () => {
    const [dark = "", light = ""] = theme.split(':root[data-theme="light"] {');
    expect(dark).toContain("--color-chosen-edge: #8a8a8a;");
    expect(light).toContain("--color-chosen-edge: transparent;");
  });
});
