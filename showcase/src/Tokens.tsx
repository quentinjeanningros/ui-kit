import type { CSSProperties } from "react";

const COLORS = [
  "bg",
  "surface",
  "surface-raised",
  "field",
  "field-hover",
  "field-fill",
  "field-active",
  "border",
  "text",
  "text-muted",
  "text-subtle",
  "primary",
  "primary-hover",
  "primary-active",
  "on-primary",
  "accent",
  "danger",
  "checker-a",
  "checker-b",
  "board",
  "frame-edge",
].map((name) => `--color-${name}`);

const TEXT = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => `--text-${size}`);
const SPACE = [1, 2, 3, 4, 5, 6, 8].map((step) => `--space-${step}`);
const RADII = ["sm", "md", "lg"].map((size) => `--radius-${size}`);
const OTHER = [
  "--font-sans",
  "--font-mono",
  "--tracking-caps",
  "--row-height",
  "--panel-width",
  "--panel-gap",
  "--duration-fast",
  "--duration-normal",
  "--ease-out",
  "--opacity-disabled",
  "--shadow-panel",
];

const read = (token: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(token).trim();

/** Every token with its current value; re-rendered (via `key`) when the theme changes. */
export function Tokens() {
  return (
    <div className="sc-tokens">
      <h3 className="sc-subtitle">Color</h3>
      <div className="sc-swatches">
        {COLORS.map((token) => (
          <div key={token} className="sc-swatch">
            <span className="sc-swatch__chip" style={{ background: `var(${token})` }} />
            <code>{token}</code>
            <span className="sc-muted">{read(token)}</span>
          </div>
        ))}
      </div>

      <h3 className="sc-subtitle">Type</h3>
      <div className="sc-scale">
        {TEXT.map((token) => (
          <div key={token} className="sc-scale__row">
            <code>{token}</code>
            <span style={{ fontSize: `var(${token})` }}>Scrub to change the value</span>
            <span className="sc-muted">{read(token)}</span>
          </div>
        ))}
        <div className="sc-scale__row">
          <code>--font-mono</code>
          <span style={{ fontFamily: "var(--font-mono)" }}>0123456789 #2F6FE4</span>
          <span className="sc-muted">Geist Mono</span>
        </div>
      </div>

      <h3 className="sc-subtitle">Spacing and radius</h3>
      <div className="sc-scale">
        {SPACE.map((token) => (
          <div key={token} className="sc-scale__row">
            <code>{token}</code>
            <span className="sc-bar" style={{ width: `var(${token})` }} />
            <span className="sc-muted">{read(token)}</span>
          </div>
        ))}
        {RADII.map((token) => (
          <div key={token} className="sc-scale__row">
            <code>{token}</code>
            <span className="sc-radius" style={{ "--r": `var(${token})` } as CSSProperties} />
            <span className="sc-muted">{read(token)}</span>
          </div>
        ))}
      </div>

      <h3 className="sc-subtitle">Size, motion and the rest</h3>
      <div className="sc-scale">
        {OTHER.map((token) => (
          <div key={token} className="sc-scale__row">
            <code>{token}</code>
            <span className="sc-muted sc-value">{read(token)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
