import type { CSSProperties } from "react";

const COLORS = [
  "bg",
  "surface",
  "surface-raised",
  "field",
  "field-hover",
  "field-fill",
  "field-active",
  "field-edge",
  "control-edge",
  "switch-thumb",
  "chosen-edge",
  "border",
  "text",
  "text-muted",
  "text-subtle",
  "primary",
  "primary-hover",
  "primary-active",
  "on-primary",
  "accent",
  "accent-hover",
  "on-accent",
  "focus",
  "selection",
  "danger",
  "checker-a",
  "checker-b",
  "board",
  "frame-edge",
  "tooltip",
  "calendar",
  "skeleton",
  "skeleton-dot",
].map((name) => `--color-${name}`);

/** Text tokens shown as a sample on the fill they are made for. */
const ON_FILL: Record<string, string> = {
  "--color-on-primary": "--color-primary",
  "--color-on-accent": "--color-accent",
};

const TEXT = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => `--text-${size}`);
const SPACE = [1, 2, 3, 4, 5, 6, 8].map((step) => `--space-${step}`);
const RADII = ["sm", "md", "lg"].map((size) => `--radius-${size}`);
const OTHER = [
  "--font-sans",
  "--font-mono",
  "--line-text",
  "--text-drop",
  "--row-height",
  "--panel-width",
  "--panel-gap",
  "--duration-fast",
  "--duration-normal",
  "--duration-exit",
  "--duration-sweep",
  "--ease-out",
  "--opacity-disabled",
  "--shadow-panel",
  "--shadow-tooltip",
];

const read = (token: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(token).trim();

/** Every token with its current value; re-rendered (via `key`) when the theme changes. */
export function Tokens() {
  return (
    <div className="sc-tokens">
      <h3 className="sc-subtitle">Color</h3>
      <p className="sc-intro">
        Grays only, R = G = B. The accent is the soft blue #A2C1EA of the owner's VS Code and Orca
        themes, darkened in light for contrast: focus rings (at 75% in dark), selections at low
        alpha, and solid fills with --color-on-accent text.
      </p>
      <div className="sc-swatches">
        {COLORS.map((token) => {
          const fill = ON_FILL[token];
          return (
            <div key={token} className="sc-swatch">
              {fill ? (
                <span
                  className="sc-swatch__chip"
                  style={{ background: `var(${fill})`, color: `var(${token})` }}
                >
                  Aa
                </span>
              ) : (
                <span className="sc-swatch__chip" style={{ background: `var(${token})` }} />
              )}
              <code>{token}</code>
              <span className="sc-muted">{read(token)}</span>
            </div>
          );
        })}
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
