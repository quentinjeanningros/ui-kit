import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("dist/styles.css", "utf8");

/** `--text-drop` as the browser works it out at a font size, on a screen at 2x. */
function drop(em: number): number {
  const value = css.match(/min-resolution: 2dppx\)[^}]*--text-drop:([^;]+);/)?.[1] ?? "";
  const script = value
    .replace(/([\d.]+)em/g, (_, n) => String(Number(n) * em))
    .replace(/([\d.]+)px/g, "$1")
    .replace(/\bround\(/g, "near(")
    .replace(/\bmax\(/g, "Math.max(");
  const near = (n: number, step: number) => Math.round(n / step) * step;
  return new Function("near", `return ${script}`)(near);
}

test("the drop is 1px only at the sizes whose capitals land nearer the top", () => {
  const sizes = [10, 11, 12, 13, 14, 16, 22, 32];
  expect(sizes.filter((size) => drop(size) === 1)).toEqual([12, 16]);
  expect(sizes.filter((size) => drop(size) !== 1).map(drop)).toEqual([0, 0, 0, 0, 0, 0]);
});

test("a component's own padding comes before the rule that centres its text", () => {
  const rule = css.indexOf("padding-block: var(--text-drop) 0");
  expect(rule).toBeGreaterThan(css.indexOf(".uk-tooltip {"));
  expect(rule).toBeGreaterThan(css.indexOf(".uk-button {"));
});
