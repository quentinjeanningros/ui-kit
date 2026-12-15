import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { type Hsv, hexToHsv, hsvToHex, normalizeHex } from "../lib/color";
import { clamp } from "../lib/math";
import { Tooltip } from "./Tooltip";

/** Neutral basics and a spread of hues. Apps pass their own palette through `swatches`. */
export const DEFAULT_SWATCHES = [
  "#000000",
  "#404040",
  "#9a9a9a",
  "#ffffff",
  "#e5322d",
  "#ff8a00",
  "#ffcc00",
  "#2fbf71",
  "#2f6fe4",
  "#7b3fe4",
] as const;

export interface ColorPickerProps {
  /** #rrggbb */
  value: string;
  onChange: (value: string) => void;
  /** Swatches under the hex input; an empty list hides them. */
  swatches?: readonly string[];
  id?: string;
}

/**
 * Saturation/brightness area, hue bar, hex input and swatches. No alpha.
 * HSV is kept locally: converting grays back from hex would lose the hue.
 */
export function ColorPicker({
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
  id,
}: ColorPickerProps) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [seenValue, setSeenValue] = useState(value);
  if (value !== seenValue) {
    setSeenValue(value);
    if (value.toLowerCase() !== hsvToHex(hsv)) setHsv(hexToHsv(value));
  }

  const update = (next: Hsv) => {
    setHsv(next);
    const hex = hsvToHex(next);
    if (hex !== value.toLowerCase()) onChange(hex);
  };

  const fromArea = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    update({
      ...hsv,
      s: clamp((event.clientX - box.left) / box.width, 0, 1),
      v: 1 - clamp((event.clientY - box.top) / box.height, 0, 1),
    });
  };

  const fromHue = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    update({ ...hsv, h: clamp((event.clientX - box.left) / box.width, 0, 1) * 360 });
  };

  const onAreaKey = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.01;
    const moves: Record<string, Partial<Hsv>> = {
      ArrowLeft: { s: clamp(hsv.s - step, 0, 1) },
      ArrowRight: { s: clamp(hsv.s + step, 0, 1) },
      ArrowDown: { v: clamp(hsv.v - step, 0, 1) },
      ArrowUp: { v: clamp(hsv.v + step, 0, 1) },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    update({ ...hsv, ...move });
  };

  const onHueKey = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 1;
    const delta = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step }[
      event.key
    ];
    if (delta === undefined) return;
    event.preventDefault();
    update({ ...hsv, h: (hsv.h + delta + 360) % 360 });
  };

  const capture = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    return true;
  };
  const captured = (event: PointerEvent<HTMLDivElement>) =>
    event.currentTarget.hasPointerCapture?.(event.pointerId) ?? false;
  const current = hsvToHex(hsv);
  const pureHue = hsvToHex({ h: hsv.h, s: 1, v: 1 });

  return (
    <div id={id} className="uk-picker">
      <div
        className="uk-picker__area"
        style={{ backgroundColor: pureHue }}
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        onPointerDown={(event) => {
          if (capture(event)) fromArea(event);
        }}
        onPointerMove={(event) => {
          if (captured(event)) fromArea(event);
        }}
        onKeyDown={onAreaKey}
      >
        <span
          className="uk-picker__thumb"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: current }}
        />
      </div>

      <div
        className="uk-picker__hue"
        role="slider"
        tabIndex={0}
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuetext={`${Math.round(hsv.h)} degrees`}
        onPointerDown={(event) => {
          if (capture(event)) fromHue(event);
        }}
        onPointerMove={(event) => {
          if (captured(event)) fromHue(event);
        }}
        onKeyDown={onHueKey}
      >
        <span
          className="uk-picker__thumb"
          style={{ left: `${(hsv.h / 360) * 100}%`, background: pureHue }}
        />
      </div>

      <HexInput key={current} value={current} onCommit={(hex) => update(hexToHsv(hex))} />

      {swatches.length > 0 && (
        <div className="uk-picker__swatches uk:grid uk:grid-cols-[repeat(10,1fr)] uk:gap-1">
          {swatches.map((swatch) => (
            <Tooltip key={swatch} label={swatch.toUpperCase()}>
              <button
                type="button"
                className="uk-picker__swatch"
                style={{ background: swatch }}
                aria-label={swatch.toUpperCase()}
                aria-pressed={swatch.toLowerCase() === current}
                onClick={() => update(hexToHsv(swatch))}
              />
            </Tooltip>
          ))}
        </div>
      )}
    </div>
  );
}

/** Hex text field: commits on Enter or blur, reverts if the text is not a color. */
function HexInput({ value, onCommit }: { value: string; onCommit: (hex: string) => void }) {
  const [draft, setDraft] = useState(value.slice(1));
  const commit = () => {
    const hex = normalizeHex(draft);
    setDraft((hex ?? value).slice(1));
    if (hex) onCommit(hex);
  };
  return (
    <label className="uk-picker__hex">
      <span className="uk-picker__hex-label uk:font-mono uk:text-xs uk:text-text-subtle">#</span>
      <input
        className="uk-picker__hex-input"
        aria-label="Hex color"
        value={draft}
        maxLength={7}
        spellCheck={false}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
    </label>
  );
}
