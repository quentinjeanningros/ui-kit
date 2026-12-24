import { Check, ChevronDown } from "lucide-react";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useDismiss } from "../hooks/useDismiss";
import { Panel } from "./Panel";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectFieldProps<T extends string> {
  label: string;
  /** Ids of the text that describes the field, such as a hint under its row. */
  "aria-describedby"?: string;
  value: T;
  options: readonly SelectOption<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
}

const TYPE_AHEAD_MS = 500;
const PAGE = 10;

/**
 * Finds the option the typed letters point to. Repeating one letter cycles
 * through the options starting with it; a longer query matches from the
 * current option on.
 */
export function typeAheadMatch(
  labels: readonly string[],
  query: string,
  current: number,
): number | undefined {
  const lower = query.toLowerCase();
  const repeated = [...lower].every((char) => char === lower[0]);
  const search = repeated ? lower.slice(0, 1) : lower;
  const start = repeated ? current + 1 : Math.max(current, 0);
  for (let offset = 0; offset < labels.length; offset += 1) {
    const index = (start + offset) % labels.length;
    if (labels[index]?.toLowerCase().startsWith(search)) return index;
  }
  return undefined;
}

/**
 * Row that opens a list of choices, for choices too long for a segmented
 * control. A select-only combobox (WAI-ARIA pattern): focus stays on the row
 * while the arrows, Home / End and typed letters move through the list.
 */
export function SelectField<T extends string>({
  label,
  "aria-describedby": describedBy,
  value,
  options,
  disabled = false,
  onChange,
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [placement, setPlacement] = useState<"bottom" | "top">("bottom");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ query: "", at: 0 });
  const id = useId();
  const labelId = `${id}-label`;
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const selected = options.findIndex((option) => option.value === value);
  const last = options.length - 1;

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
    setTimeout(() => {
      if (document.activeElement === document.body) triggerRef.current?.focus();
    });
  }, []);
  useDismiss(rootRef, close, open);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const list = listRef.current;
    if (!open || !root || !list) return;
    const rect = root.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setPlacement(below < list.offsetHeight + 8 && rect.top > below ? "top" : "bottom");
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(optionId(active))?.scrollIntoView?.({ block: "nearest" });
  });

  const openAt = (index: number) => {
    setActive(Math.min(Math.max(index, 0), last));
    setOpen(true);
  };

  const pick = (index: number) => {
    const option = options[index];
    if (option && option.value !== value) onChange(option.value);
    close();
  };

  const typeAhead = (char: string) => {
    const now = Date.now();
    const query = now - typed.current.at < TYPE_AHEAD_MS ? typed.current.query + char : char;
    typed.current = { query, at: now };
    const labels = options.map((option) => option.label);
    const match = typeAheadMatch(labels, query, open ? active : selected);
    if (match !== undefined) openAt(match);
    else if (!open) openAt(selected);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || options.length === 0) return;
    const { key, altKey } = event;
    if (key.length === 1 && key !== " " && !event.ctrlKey && !event.metaKey && !altKey) {
      event.preventDefault();
      typeAhead(key);
      return;
    }
    if (!open) {
      const opens: Record<string, number> = {
        ArrowDown: selected,
        ArrowUp: selected,
        Enter: selected,
        " ": selected,
        Home: 0,
        End: last,
      };
      const target = opens[key];
      if (target === undefined) return;
      event.preventDefault();
      openAt(target);
      return;
    }
    if (key === "Tab") {
      pick(active);
      return;
    }
    if (key === "Enter" || key === " " || (key === "ArrowUp" && altKey)) {
      event.preventDefault();
      pick(active);
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      Home: 0,
      End: last,
      PageDown: active + PAGE,
      PageUp: active - PAGE,
    };
    const target = moves[key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(Math.min(Math.max(target, 0), last));
  };

  return (
    <div ref={rootRef} className="uk-row uk-select" data-active={open || undefined}>
      <span id={labelId} className="uk-row__label">
        {label}
      </span>
      <div
        ref={triggerRef}
        className="uk-select__trigger"
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (disabled) return;
          if (open) close();
          else openAt(selected);
        }}
        onKeyDown={onKeyDown}
      >
        <span className="uk-select__value uk:pointer-events-none uk:relative uk:truncate uk:font-mono uk:text-text">
          {options[selected]?.label}
        </span>
        <ChevronDown
          size={12}
          className="uk-select__chevron uk:pointer-events-none uk:relative uk:flex-none uk:text-text-subtle"
          aria-hidden
        />
      </div>
      {open && (
        <Panel
          ref={listRef}
          raised
          id={listId}
          className="uk-select__list"
          role="listbox"
          aria-labelledby={labelId}
          data-placement={placement}
        >
          {options.map((option, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox handles the keys (aria-activedescendant)
            // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocusable; the combobox keeps focus
            <div
              key={option.value}
              id={optionId(index)}
              className="uk-select__option"
              role="option"
              aria-selected={index === selected}
              data-active={index === active || undefined}
              onMouseDown={(event) => event.preventDefault()}
              onPointerMove={() => setActive(index)}
              onClick={() => pick(index)}
            >
              <Check size={14} className="uk-select__check" aria-hidden />
              <span className="uk-select__option-label uk:truncate">{option.label}</span>
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}
