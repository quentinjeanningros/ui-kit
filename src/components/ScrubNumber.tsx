import { useNumberScrub } from "../hooks/useNumberScrub";
import { valueText } from "../lib/valueText";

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
      className="uk-scrub"
      data-editing={editing || undefined}
      data-active={scrubbing || undefined}
    >
      {!editing && <span aria-hidden>{formatted}</span>}
      <span
        {...targetProps}
        className="uk-scrub__hit"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueText(formatted, unit)}
        aria-disabled={disabled || undefined}
      />
      {editing && (
        <input
          {...inputProps}
          className="uk-scrub__input"
          aria-label={label}
          // biome-ignore lint/a11y/noAutofocus: the input only appears after the user asks to type
          autoFocus
        />
      )}
      {unit && (
        <span className="uk-scrub__unit uk:text-text-subtle" aria-hidden>
          {unit}
        </span>
      )}
    </span>
  );
}
