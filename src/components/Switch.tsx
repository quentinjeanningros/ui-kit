import { useId } from "react";

export interface SwitchProps {
  /** Row label; without it the switch stands alone and needs `ariaLabel`. */
  label?: string;
  /** Accessible name when there is no visible label. */
  ariaLabel?: string;
  /** Ids of the text that describes the switch, such as a hint under its row. */
  "aria-describedby"?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

/**
 * On / off toggle. Built on a native checkbox with the switch role, so Space
 * toggles it and a click on the row's label does too.
 */
export function Switch({
  label,
  ariaLabel,
  "aria-describedby": describedBy,
  checked,
  disabled = false,
  onChange,
}: SwitchProps) {
  const id = useId();
  const track = (
    <span className="uk-switch" data-checked={checked || undefined}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="uk-switch__native"
        checked={checked}
        aria-checked={checked}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={describedBy}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span className="uk-switch__thumb" />
    </span>
  );

  if (!label) return track;
  return (
    <label htmlFor={id} className="uk-row uk-switch-row" aria-disabled={disabled || undefined}>
      <span className="uk-row__label">{label}</span>
      {track}
    </label>
  );
}
