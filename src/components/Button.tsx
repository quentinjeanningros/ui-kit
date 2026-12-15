import { type ButtonHTMLAttributes, type ReactNode, type Ref, useMemo } from "react";
import { cx } from "../lib/cx";
import { joinIds, mergeRefs } from "../lib/merge";
import type { TooltipPlacement } from "../lib/placement";
import { nameOf, type TooltipOptions, useTooltip } from "./Tooltip";

interface TooltipButtonProps {
  ref?: Ref<HTMLButtonElement>;
  /** Keys shown in the tooltip after its label, e.g. "Ctrl D". */
  shortcut?: string;
  /** The tooltip's preferred side. Default "top". */
  tooltipPlacement?: TooltipPlacement;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, TooltipButtonProps {
  variant?: "primary" | "secondary" | "ghost";
  /** Stretch to the container width. */
  block?: boolean;
  icon?: ReactNode;
  /** Shown in the kit's tooltip, not the browser's. */
  title?: string;
}

/** The button's ref with the tooltip's, and its describedby with the tooltip's id. */
function useButtonTooltip(
  options: TooltipOptions,
  ref: Ref<HTMLButtonElement> | undefined,
  describedBy: string | undefined,
) {
  const tooltip = useTooltip<HTMLButtonElement>(options);
  const merged = useMemo(() => mergeRefs(tooltip.ref, ref), [tooltip.ref, ref]);
  return {
    ref: merged,
    describedBy: joinIds(describedBy, tooltip.describedBy),
    tooltip: tooltip.tooltip,
  };
}

export function Button({
  variant = "secondary",
  block = false,
  icon,
  title = "",
  ref,
  shortcut,
  tooltipPlacement,
  "aria-describedby": describedBy,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const name = nameOf(rest["aria-label"], children);
  const options = { label: title, name, shortcut, placement: tooltipPlacement };
  const tip = useButtonTooltip(options, ref, describedBy);
  return (
    <>
      <button
        ref={tip.ref}
        type={type}
        aria-describedby={tip.describedBy}
        className={cx("uk-button", `uk-button--${variant}`, block && "uk-button--block", className)}
        {...rest}
      >
        {icon}
        {children}
      </button>
      {tip.tooltip}
    </>
  );
}

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">,
    TooltipButtonProps {
  /** Accessible name, also shown as a tooltip. */
  label: string;
  /** Tooltip text when it should differ from the label. */
  title?: string;
  icon: ReactNode;
  variant?: "secondary" | "ghost";
}

/** Square button with only an icon. Pass `aria-pressed` for a toggle. */
export function IconButton({
  label,
  icon,
  variant = "ghost",
  title,
  ref,
  shortcut,
  tooltipPlacement,
  "aria-describedby": describedBy,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  const options = { label: title ?? label, name: label, shortcut, placement: tooltipPlacement };
  const tip = useButtonTooltip(options, ref, describedBy);
  return (
    <>
      <button
        ref={tip.ref}
        type={type}
        aria-label={label}
        aria-describedby={tip.describedBy}
        className={cx("uk-button", `uk-button--${variant}`, "uk-button--icon", className)}
        {...rest}
      >
        {icon}
      </button>
      {tip.tooltip}
    </>
  );
}
