import type { KeyboardEvent, ReactNode } from "react";
import { cx } from "../lib/cx";
import { Panel } from "./Panel";

export interface ToolbarProps {
  /** Accessible name, e.g. "Tools". */
  label: string;
  className?: string;
  children: ReactNode;
}

/** Left / Right / Home / End move focus between the bar's own buttons, skipping open popovers. */
function onToolbarKey(event: KeyboardEvent<HTMLDivElement>) {
  if ((event.target as HTMLElement).closest(".uk-popover__panel")) return;
  const buttons = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
  ].filter((button) => !button.closest(".uk-popover__panel"));
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const last = buttons.length - 1;
  const targets: Record<string, number> = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index <= 0 ? last : index - 1,
    Home: 0,
    End: last,
  };
  const target = targets[event.key];
  if (target === undefined || last < 0) return;
  event.preventDefault();
  buttons[target]?.focus();
}

/**
 * Horizontal bar of IconButtons (tools, toggles with `aria-pressed`) and
 * Popovers with `placement="top"` for a bar at the bottom. Position it from the parent.
 */
export function Toolbar({ label, className, children }: ToolbarProps) {
  return (
    <Panel
      className={cx("uk-toolbar", className)}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onToolbarKey}
    >
      {children}
    </Panel>
  );
}

export function ToolbarDivider() {
  return <hr className="uk-toolbar__divider" aria-orientation="vertical" />;
}
