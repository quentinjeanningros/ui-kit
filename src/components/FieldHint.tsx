import type { ReactNode } from "react";

/** Small muted mono line under a row, e.g. "2048 × 2048 px". */
export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="uk-hint">{children}</p>;
}
