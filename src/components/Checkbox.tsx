import { useId, useLayoutEffect, useRef } from "react";

interface CheckboxState {
  checked: boolean;
  /** Partly on: only some of what is under it is on. Wins over `checked`; a click turns it on. */
  indeterminate?: boolean;
  disabled?: boolean;
  /** A second, quieter line under the label; not shown without one. */
  description?: string;
  onChange: (checked: boolean) => void;
}

interface LabelledCheckbox extends CheckboxState {
  /** Row label; without it the box stands alone and needs `ariaLabel`. */
  label: string;
  ariaLabel?: string;
}

interface NamedCheckbox extends CheckboxState {
  label?: string;
  /** Accessible name when there is no visible label. */
  ariaLabel: string;
}

/** A checkbox always has a name: a `label`, an `ariaLabel`, or both (the label then wins). */
export type CheckboxProps = LabelledCheckbox | NamedCheckbox;

/**
 * On / off / partly on box, on a native checkbox, so Space toggles it and a click anywhere on
 * the row does too.
 */
export function Checkbox({
  label,
  description,
  ariaLabel,
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
}: CheckboxProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const input = useRef<HTMLInputElement>(null);
  const on = checked && !indeterminate;

  // Only a property, not an attribute, and the browser clears it on every click.
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  });

  const box = (
    <span
      className="uk-checkbox"
      data-checked={on || indeterminate || undefined}
      data-mixed={indeterminate || undefined}
    >
      <input
        ref={input}
        id={id}
        type="checkbox"
        className="uk-checkbox__native"
        checked={on}
        aria-checked={indeterminate ? "mixed" : checked}
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={label && description ? descriptionId : undefined}
        disabled={disabled}
        onChange={(event) => {
          const next = event.currentTarget.checked;
          event.currentTarget.indeterminate = indeterminate;
          onChange(next);
        }}
      />
      <svg className="uk-checkbox__mark" viewBox="0 0 16 16" aria-hidden="true">
        <path className="uk-checkbox__tick" d="M3.5 8.2l3 3 6-6.4" />
        <path className="uk-checkbox__dash" d="M4.5 8h7" />
      </svg>
    </span>
  );

  if (!label) return box;
  return (
    <label htmlFor={id} className="uk-checkbox-row" aria-disabled={disabled || undefined}>
      {box}
      <span className="uk-checkbox-row__text">
        <span id={labelId} className="uk-checkbox-row__label">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="uk-checkbox-row__description">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
