import { ChevronDown } from "lucide-react";
import { type ComponentProps, type ReactNode, type Ref, useRef } from "react";
import type { TypedText } from "../hooks/useTypedText";
import { cx } from "../lib/cx";
import { mergeRefs } from "../lib/merge";

export interface PickerRowProps
  extends Omit<ComponentProps<"input">, "value" | "onChange" | "onBlur" | "children"> {
  icon: ReactNode;
  /** The value as text, "" when empty. */
  text: string;
  typed: TypedText;
  /** Digits in the mono font. */
  mono?: boolean;
  invalid: boolean;
  /** Whether its popover is open. */
  open?: boolean;
  rowRef?: Ref<HTMLDivElement>;
  /** A click on the row, on its text or beside it. */
  onPress?: (onText: boolean) => void;
  /** After a change of the text by hand. */
  onType?: () => void;
  /** The popover. */
  children?: ReactNode;
}

/** The box of a date or time: an icon, the text to type in and a chevron. */
export function PickerRow({
  icon,
  text,
  typed,
  mono = false,
  invalid,
  open = false,
  rowRef,
  onPress,
  onType,
  children,
  ref,
  disabled,
  ...input
}: PickerRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the input inside has the keys
    // biome-ignore lint/a11y/noStaticElementInteractions: a larger target for the input
    <div
      ref={rowRef}
      className="uk-picker-field__row"
      data-open={open || undefined}
      data-invalid={invalid || undefined}
      aria-disabled={disabled || undefined}
      onMouseDown={(event) => {
        if (event.target !== inputRef.current) event.preventDefault();
      }}
      onClick={(event) => {
        if (disabled) return;
        inputRef.current?.focus();
        onPress?.(event.target === inputRef.current);
      }}
    >
      {icon}
      <input
        ref={mergeRefs(inputRef, ref)}
        className={cx("uk-picker-field__input", mono && "uk-picker-field__input--mono")}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        value={typed.draft ?? text}
        onChange={(event) => {
          typed.type(event.currentTarget.value);
          onType?.();
        }}
        onBlur={typed.leave}
        {...input}
      />
      <ChevronDown size={14} className="uk-picker-field__chevron" aria-hidden />
      {children}
    </div>
  );
}
