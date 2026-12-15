import type { Ref } from "react";

export interface TextAreaFieldProps {
  label: string;
  value: string;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  disabled?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
  onChange: (value: string) => void;
}

/** Multi-line text with a small label above it. */
export function TextAreaField({
  label,
  value,
  rows = 2,
  maxLength,
  placeholder,
  disabled = false,
  ref,
  onChange,
}: TextAreaFieldProps) {
  return (
    <label className="uk-textarea">
      <span className="uk-textarea__label uk:text-sm uk:text-text-muted">{label}</span>
      <textarea
        ref={ref}
        className="uk-textarea__input"
        value={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck={false}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </label>
  );
}
