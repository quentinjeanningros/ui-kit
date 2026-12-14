import type { ReactNode } from "react";
import { cx } from "../lib/cx";

export interface ReadoutRowProps {
  label: string;
  value: ReactNode;
  /** Optional trailing control, e.g. an IconButton. */
  action?: ReactNode;
}

/** Read-only row: label, mono value and an optional action on the right. */
export function ReadoutRow({ label, value, action }: ReadoutRowProps) {
  return (
    <div className={cx("uk-row", "uk-readout", action !== undefined && "uk-readout--action")}>
      <span className="uk-row__label">{label}</span>
      <output className="uk-row__value">{value}</output>
      {action}
    </div>
  );
}
