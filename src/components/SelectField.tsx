import { ChevronDown } from "lucide-react";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
}

/** Row with a native dropdown, for choices too long for a segmented control. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  disabled = false,
  onChange,
}: SelectFieldProps<T>) {
  return (
    <label className="uk-row uk-select">
      <span className="uk-row__label">{label}</span>
      <select
        className="uk-select__native"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const picked = options.find((option) => option.value === event.currentTarget.value);
          if (picked) onChange(picked.value);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={12} className="uk-select__chevron" aria-hidden />
    </label>
  );
}
