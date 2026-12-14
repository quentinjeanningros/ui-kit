import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  /** Stretch to the container width. */
  block?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "secondary",
  block = false,
  icon,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx("uk-button", `uk-button--${variant}`, block && "uk-button--block", className)}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Accessible name, also shown as a tooltip. */
  label: string;
  icon: ReactNode;
  variant?: "secondary" | "ghost";
}

/** Square button with only an icon. Pass `aria-pressed` for a toggle. */
export function IconButton({
  label,
  icon,
  variant = "ghost",
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx("uk-button", `uk-button--${variant}`, "uk-button--icon", className)}
      {...rest}
    >
      {icon}
    </button>
  );
}
