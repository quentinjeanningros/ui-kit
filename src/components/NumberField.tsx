import { useNumberScrub } from "../hooks/useNumberScrub";

export interface NumberFieldProps {
  /** Short label, e.g. "X" or "W". */
  label: string;
  /** Accessible name when the label is an abbreviation, e.g. "Width". */
  ariaLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** How much one pixel of drag changes the value. Default: one step. */
  perPixel?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/**
 * Compact numeric row for values without a meaningful range to fill
 * (positions, sizes, angles). Drag sideways to scrub, click to type.
 */
export function NumberField({
  label,
  ariaLabel,
  value,
  min,
  max,
  step = 1,
  unit,
  perPixel = step,
  disabled = false,
  onChange,
}: NumberFieldProps) {
  const { editing, scrubbing, formatted, targetProps, inputProps } = useNumberScrub<HTMLDivElement>(
    {
      value,
      min,
      max,
      step,
      disabled,
      onChange,
      pixelsPerRange: (max - min) / perPixel,
    },
  );
  const name = ariaLabel ?? label;

  return (
    <div
      {...targetProps}
      className="uk-row uk-number"
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={name}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={unit ? `${formatted} ${unit}` : formatted}
      aria-disabled={disabled || undefined}
      data-editing={editing || undefined}
      data-active={scrubbing || undefined}
      title={name}
    >
      <span className="uk-row__label">{label}</span>
      {editing ? (
        <input
          {...inputProps}
          className="uk-row__input"
          aria-label={name}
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
