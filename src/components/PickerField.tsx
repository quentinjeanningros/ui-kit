import { ChevronDown } from "lucide-react";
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
import { cx } from "../lib/cx";
import { joinIds } from "../lib/merge";
import { Panel } from "./Panel";

export interface PickerFieldProps<T> {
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
  read: (typed: string) => T | undefined;
  /** Shown for typed text that `read` does not understand. */
  unreadable: string;
  /** Why a typed value cannot be taken, if so. */
  refuse: (value: T) => string | undefined;
  /** The value typed and confirmed, null when the text is emptied. */
  onCommit: (value: T | null) => void;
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
  mono = false,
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
  const [draft, setDraft] = useState<string | null>(null);
  const [refused, setRefused] = useState<string>();
  const [entering, setEntering] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const placed = usePlacedPanel(rowRef, panelRef, open, "bottom", "start");
  const id = useId();
  const panelId = `${id}-panel`;
  const messageId = `${id}-message`;
  const message = refused ?? error;
  const typed = draft === null ? undefined : read(draft);
  const usable = typed !== undefined && refuse(typed) === undefined ? typed : undefined;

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

  const forget = () => {
    setDraft(null);
    setRefused(undefined);
  };

  const take = (value: T) => {
    forget();
    onCommit(value);
  };

  /** Takes the typed text; gives the reason when it cannot. */
  const commit = (): string | undefined => {
    if (draft === null) return undefined;
    if (draft.trim() === "") onCommit(null);
    else if (typed === undefined) return unreadable;
    else if (usable === undefined) return refuse(typed);
    else onCommit(usable);
    forget();
    return undefined;
  };

  const onInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") forget();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setEntering(true);
    }
    if (event.key === "Enter" && (open || draft !== null)) {
      event.preventDefault();
      const reason = commit();
      setRefused(reason);
      if (!reason) close();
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
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the input inside has the keys */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a larger target for the input */}
      <div
        ref={rowRef}
        className="uk-picker-field__row"
        data-open={open || undefined}
        data-invalid={message !== undefined || undefined}
        aria-disabled={disabled || undefined}
        onMouseDown={(event) => {
          if (event.target !== inputRef.current) event.preventDefault();
        }}
        onClick={(event) => {
          if (disabled) return;
          inputRef.current?.focus();
          setOpen(event.target === inputRef.current || !open);
        }}
      >
        {icon}
        <input
          ref={inputRef}
          className={cx("uk-picker-field__input", mono && "uk-picker-field__input--mono")}
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-invalid={message !== undefined || undefined}
          aria-describedby={joinIds(message && messageId)}
          disabled={disabled}
          placeholder={placeholder}
          value={draft ?? text}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setRefused(undefined);
            setOpen(true);
          }}
          onKeyDown={onInputKey}
          onBlur={() => {
            commit();
            forget();
          }}
        />
        <ChevronDown size={14} className="uk-picker-field__chevron" aria-hidden />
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
            {children(usable, take, close)}
          </Panel>
        )}
      </div>
      {message && (
        <p id={messageId} className="uk-picker-field__message" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
