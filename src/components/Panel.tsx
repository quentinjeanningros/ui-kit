import type { ComponentProps } from "react";
import { cx } from "../lib/cx";

export interface PanelProps extends ComponentProps<"div"> {
  /** Opaque surface for menus and popovers that overlap other panels. */
  raised?: boolean;
}

/** Floating surface. Position it from the parent. */
export function Panel({ raised = false, className, ...rest }: PanelProps) {
  return <div className={cx("uk-panel", raised && "uk-panel--raised", className)} {...rest} />;
}
