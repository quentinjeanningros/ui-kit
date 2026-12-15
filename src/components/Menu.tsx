import { Check } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { Button } from "./Button";
import { usePopoverClose } from "./Popover";

export interface MenuProps {
  /** Accessible name, e.g. "Board". */
  label: string;
  children: ReactNode;
}

const ITEM = '[role="menuitem"]:not(:disabled)';

/** Moves focus between a menu's items: Up / Down wrap around, Home / End jump. */
function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(ITEM)];
  if (items.length === 0) return;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const last = items.length - 1;
  const targets: Record<string, number> = {
    ArrowDown: index < 0 || index === last ? 0 : index + 1,
    ArrowUp: index <= 0 ? last : index - 1,
    Home: 0,
    End: last,
  };
  const target = targets[event.key];
  if (target === undefined) return;
  event.preventDefault();
  items[target]?.focus();
}

/** Vertical list of actions, usually inside a Popover with `kind="menu"`. */
export function Menu({ label, children }: MenuProps) {
  return (
    <div
      className="uk-menu uk:flex uk:flex-col uk:gap-0.5"
      role="menu"
      aria-label={label}
      onKeyDown={onMenuKey}
    >
      {children}
    </div>
  );
}

export interface MenuItemProps {
  icon?: ReactNode;
  /** Trailing muted text: a shortcut or a short note. */
  hint?: ReactNode;
  disabled?: boolean;
  /** Marks the item that is already the current choice, with a check. */
  current?: boolean;
  /** Keep the popover open after the pick. */
  keepOpen?: boolean;
  onSelect: () => void;
  children: ReactNode;
}

export function MenuItem({
  icon,
  hint,
  disabled,
  current,
  keepOpen = false,
  onSelect,
  children,
}: MenuItemProps) {
  const close = usePopoverClose();
  return (
    <Button
      variant="ghost"
      role="menuitem"
      className="uk-menu__item"
      icon={icon}
      disabled={disabled}
      aria-current={current || undefined}
      onClick={() => {
        onSelect();
        if (!keepOpen) close();
      }}
    >
      {children}
      {hint && <span className="uk-menu__hint">{hint}</span>}
      {current && <Check size={14} className="uk-menu__check" aria-hidden />}
    </Button>
  );
}

/** Small uppercase heading between groups of items. */
export function MenuLabel({ children }: { children: ReactNode }) {
  return (
    <div className="uk-menu__label" role="presentation">
      {children}
    </div>
  );
}

export function MenuSeparator() {
  return <hr className="uk-menu__separator" />;
}
