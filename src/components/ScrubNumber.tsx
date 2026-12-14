import { useNumberScrub } from "../hooks/useNumberScrub";

export interface ScrubNumberProps {
  /** Accessible name, e.g. "Layer opacity". */
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** Inline number you drag sideways to change (or click to type). */
export function ScrubNumber({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  disabled = false,
  onChange,
}: ScrubNumberProps) {
  const { editing, scrubbing, formatted, targetProps, inputProps } =
    useNumberScrub<HTMLSpanElement>({
      value,
      min,
      max,
      step,
      disabled,
      onChange,
      pixelsPerRange: 200,
    });

  return (
    <span
      {...targetProps}
      className="uk-scrub"
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={unit ? `${formatted}${unit}` : formatted}
      aria-disabled={disabled || undefined}
      data-editing={editing || undefined}
      data-active={scrubbing || undefined}
    >
      {editing ? (
        <input
          {...inputProps}
          className="uk-scrub__input"
          aria-label={label}
          // biome-ignore lint/a11y/noAutofocus: the input only appears after the user asks to type
          autoFocus
        />
      ) : (
        formatted
      )}
      {unit && <span className="uk-scrub__unit">{unit}</span>}
    </span>
  );
}
