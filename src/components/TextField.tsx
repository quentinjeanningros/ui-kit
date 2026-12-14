export interface TextFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/** Single-line text row: label on the left, the text typed on the right. */
export function TextField({
  label,
  value,
  placeholder,
  maxLength,
  disabled = false,
  onChange,
}: TextFieldProps) {
  return (
    <label className="uk-row uk-text">
      <span className="uk-row__label">{label}</span>
      <input
        className="uk-row__input"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        spellCheck={false}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </label>
  );
}
