import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const css = readFileSync("dist/styles.css", "utf8");
const NOT_FULL = ':where(:root:not([data-motion="full"]) *)';
const REDUCED = ':where(:root[data-motion="reduced"] *)';

/** The rules guarded by `guard`, as "selector { declarations }" without the guard. */
function guarded(source: string, guard: string): string[] {
  return [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector = "", body = ""]) => ({
      selector: selector.trim(),
      body: body.trim().replace(/\s+/g, " "),
    }))
    .filter(({ selector }) => selector.endsWith(guard))
    .map(({ selector, body }) => `${selector.slice(0, -guard.length)} { ${body} }`);
}

const mediaBlocks = [
  ...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{((?:[^{}]|\{[^{}]*\})*)\}/g),
].map(([, block = ""]) => block);
const outsideMedia = mediaBlocks.reduce((rest, block) => rest.replace(block, ""), css);

describe("Reduced motion styles", () => {
  test('follow the system unless data-motion is "full"', () => {
    const rules = mediaBlocks.flatMap((block) => guarded(block, NOT_FULL));
    expect(rules).toHaveLength(mediaBlocks.length);
    expect(rules).toEqual([
      ":is(.uk-switch, .uk-switch__thumb) { transition: none; }",
      ":is(.uk-checkbox, .uk-checkbox__tick, .uk-checkbox__dash) { transition: none; }",
      ".uk-popover__panel { animation: uk-popover-fade var(--duration-exit) linear; }",
      ":is(.uk-calendar__weeks, .uk-calendar__years) { scroll-behavior: auto; }",
      ".uk-time__strip[data-slides] { transition: none; }",
      ":is(.uk-dock, :root:is([data-dock-left-motion], [data-dock-right-motion]) body) { transition: none; }",
      ':is(.uk-tooltip, .uk-tooltip[data-state="closed"]) { animation: none; }',
      ".uk-skeleton[data-state] { --uk-skeleton-band: none; animation: none; }",
      ".uk-skeleton-gate__content[data-entering] { animation: none; }",
    ]);
  });

  test("never sit on a pseudo-element, where the guard would make the selector invalid", () => {
    expect(css).not.toMatch(/::(before|after):where\(/);
  });

  test('apply whatever the system says when data-motion is "reduced"', () => {
    const system = mediaBlocks.flatMap((block) => guarded(block, NOT_FULL));
    expect(guarded(outsideMedia, REDUCED)).toEqual(system);
  });
});
