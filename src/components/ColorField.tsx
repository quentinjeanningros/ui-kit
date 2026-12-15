import { useCallback, useId, useRef, useState } from "react";
import { useDismiss } from "../hooks/useDismiss";
import { ColorPicker } from "./ColorPicker";

export interface ColorFieldProps {
  label: string;
  /** #rrggbb */
  value: string;
  swatches?: readonly string[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

/** Color row; clicking it unfolds the color picker right below. */
export function ColorField({
  label,
  value,
  swatches,
  disabled = false,
  onChange,
}: ColorFieldProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLButtonElement>(null);
  const pickerId = useId();
  const close = useCallback(() => {
    if (wrapperRef.current?.contains(document.activeElement)) rowRef.current?.focus();
    setOpen(false);
  }, []);
  useDismiss(wrapperRef, close, open);

  return (
    <div ref={wrapperRef} className="uk-color uk:flex uk:flex-col uk:gap-1">
      <button
        ref={rowRef}
        type="button"
        className="uk-row uk-color__row uk:w-full"
        aria-expanded={open}
        aria-controls={open ? pickerId : undefined}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="uk-row__label">{label}</span>
        <span className="uk-row__value">{value.toUpperCase()}</span>
        <span className="uk-color__swatch" style={{ background: value }} />
      </button>
      {open && !disabled && (
        <ColorPicker id={pickerId} value={value} swatches={swatches} onChange={onChange} />
      )}
    </div>
  );
}
