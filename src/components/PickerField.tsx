import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useDismiss } from "../hooks/useDismiss";
import { usePlacedPanel } from "../hooks/usePlacedPanel";
import { type TypedTextOptions, useTypedText } from "../hooks/useTypedText";
import { joinIds } from "../lib/merge";
import { Panel } from "./Panel";
import { PickerRow } from "./PickerRow";

export interface PickerFieldProps<T> extends TypedTextOptions<T> {
  /** Accessible name; the field shows none, as its icon says what it holds. */
  label: string;
  icon: ReactNode;
  /** The value as text, "" when empty. */
  text: string;
  placeholder: string;
  /** Digits in the mono font. */
  mono?: boolean;
  disabled: boolean;
  /** Message below the field, which turns red. */
  error: string | undefined;
  /** Accessible name of the popover. */
  panelLabel: string;
  /**
   * The popover. `typed` is what the text being typed means so far; `take` sets a picked value,
   * in place of any typed text.
   */
  children: (typed: T | undefined, take: (value: T) => void, close: () => void) => ReactNode;
}

const PANEL_STOP = '[role="grid"] [tabindex="0"], [role="listbox"]';

/**
 * The field shared by the date and time fields: typed by hand, with a popover to pick from. The
 * focus stays in the text while the pointer uses the popover; Down moves it in, Escape closes.
 */
export function PickerField<T>({
  label,
  icon,
  text,
  placeholder,
  mono,
  disabled,
  error,
  panelLabel,
  read,
  unreadable,
  refuse,
  onCommit,
  children,
}: PickerFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const [entering, setEntering] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const placed = usePlacedPanel(rowRef, panelRef, open, "bottom", "start");
  const typed = useTypedText({ read, unreadable, refuse, onCommit });
  const id = useId();
  const panelId = `${id}-panel`;
  const messageId = `${id}-message`;
  const message = typed.refused ?? error;

  const close = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) inputRef.current?.focus();
    setOpen(false);
  }, []);
  useDismiss(rootRef, close, open);

  useEffect(() => {
    if (!open || !entering) return;
    setEntering(false);
    panelRef.current?.querySelector<HTMLElement>(PANEL_STOP)?.focus({ preventScroll: true });
  }, [open, entering]);

  const take = (value: T) => {
    typed.forget();
    onCommit(value);
  };

  const onInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") typed.forget();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setEntering(true);
    }
    if (event.key === "Enter" && (open || typed.draft !== null)) {
      event.preventDefault();
      if (typed.confirm()) close();
    }
  };

  /** Digits typed in the popover go to the text: it is selected, so they replace it. */
  const onPanelKey = (event: KeyboardEvent) => {
    if (!/^\d$/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only watches the focus leave
    <div
      ref={rootRef}
      className="uk-picker-field"
      onBlur={({ relatedTarget }) => {
        if (relatedTarget && !rootRef.current?.contains(relatedTarget)) setOpen(false);
      }}
    >
      <PickerRow
        rowRef={rowRef}
        ref={inputRef}
        icon={icon}
        text={text}
        typed={typed}
        mono={mono}
        invalid={message !== undefined}
        open={open}
        onPress={(onText) => setOpen(onText || !open)}
        onType={() => setOpen(true)}
        onKeyDown={onInputKey}
        role="combobox"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-describedby={joinIds(message && messageId)}
        disabled={disabled}
        placeholder={placeholder}
      >
        {open && !disabled && (
          <Panel
            ref={panelRef}
            raised
            id={panelId}
            className="uk-popover__panel uk-picker-field__panel"
            role="dialog"
            aria-label={panelLabel}
            style={
              {
                left: placed?.left,
                top: placed?.top,
                transformOrigin: placed ? `${placed.originX}px ${placed.originY}px` : undefined,
              } as CSSProperties
            }
            onClick={(event) => event.stopPropagation()}
            onKeyDown={onPanelKey}
          >
            {children(typed.usable, take, close)}
          </Panel>
        )}
      </PickerRow>
      {message && (
        <p id={messageId} className="uk-picker-field__message" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
