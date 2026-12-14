import { type CSSProperties, useId } from "react";
import { useNumberScrub } from "../hooks/useNumberScrub";
import { clamp } from "../lib/math";

export interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/**
 * Fill-bar slider: the whole row is the track.
 * Drag horizontally to scrub (Shift = fine), click to type a value,
 * arrow keys to nudge (Shift = ×10), Page Up/Down for ×10, Home/End for min/max.
 */
export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  disabled = false,
  onChange,
}: SliderFieldProps) {
  const labelId = useId();
  const { editing, scrubbing, formatted, targetProps, inputProps } = useNumberScrub<HTMLDivElement>(
    { value, min, max, step, disabled, onChange },
  );
  const ratio = max > min ? (clamp(value, min, max) - min) / (max - min) : 0;

  return (
    <div
      {...targetProps}
      className="uk-row uk-slider"
      style={{ "--uk-ratio": ratio } as CSSProperties}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-labelledby={labelId}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={unit ? `${formatted} ${unit}` : formatted}
      aria-disabled={disabled || undefined}
      data-editing={editing || undefined}
      data-active={scrubbing || undefined}
    >
      <span className="uk-slider__fill" />
      <span id={labelId} className="uk-row__label">
        {label}
      </span>
      {editing ? (
        <input
          {...inputProps}
          className="uk-row__input"
          aria-label={label}
          // biome-ignore lint/a11y/noAutofocus: the input only appears after the user asks to type
          autoFocus
        />
      ) : (
        <span className="uk-row__value">
          {formatted}
          {unit && <span className="uk-row__unit">{unit}</span>}
        </span>
      )}
    </div>
  );
}
