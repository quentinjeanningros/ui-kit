import { type ReactNode, useId } from "react";

export interface SegmentOption<T extends string | number> {
  value: T;
  label: ReactNode;
  /** Accessible name when the label is only an icon. */
  ariaLabel?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string | number> {
  /** Row label; without it the control spans the full width. */
  label?: string;
  /** Accessible name when there is no visible label. */
  ariaLabel?: string;
  /** Ids of the text that describes the control; set on each segment, which takes the focus. */
  "aria-describedby"?: string;
  options: readonly SegmentOption<T>[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
}

/**
 * One-of-N choice. Built on native radio inputs, so arrow keys and
 * focus order come from the browser.
 */
export function SegmentedControl<T extends string | number>({
  label,
  ariaLabel,
  "aria-describedby": describedBy,
  options,
  value,
  disabled = false,
  onChange,
}: SegmentedControlProps<T>) {
  const groupName = useId();
  const labelId = useId();

  const group = (
    <div
      className="uk-segmented"
      role="radiogroup"
      aria-labelledby={label ? labelId : undefined}
      aria-label={label ? undefined : ariaLabel}
      aria-disabled={disabled || undefined}
    >
      {options.map((option) => {
        const off = disabled || option.disabled;
        return (
          <label
            key={String(option.value)}
            className="uk-segmented__option"
            data-checked={option.value === value || undefined}
            data-disabled={off || undefined}
          >
            <input
              type="radio"
              className="uk-segmented__native"
              name={groupName}
              checked={option.value === value}
              disabled={off}
              aria-label={option.ariaLabel}
              aria-describedby={describedBy}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );

  if (!label) return group;
  return (
    <div className="uk-row uk-segmented-row" aria-disabled={disabled || undefined}>
      <span id={labelId} className="uk-row__label">
        {label}
      </span>
      {group}
    </div>
  );
}
