import { ChevronDown } from "lucide-react";
import { type HTMLAttributes, type ReactNode, useId, useState } from "react";
import { cx } from "../lib/cx";

export interface SectionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** Collapsible group of rows with a small uppercase title. */
export function Section({ title, defaultOpen = true, children }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section className="uk-section" aria-label={title}>
      <button
        type="button"
        className="uk-section__header"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="uk-section__title uk:pt-optical">{title}</span>
        <ChevronDown size={12} className="uk-section__chevron" aria-hidden />
      </button>
      <div id={contentId} className="uk-section__content" hidden={!open}>
        {children}
      </div>
    </section>
  );
}

/** Lays fields out two per line, e.g. X / Y and W / H. */
export function FieldGrid({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx("uk-field-grid uk:grid uk:grid-cols-[1fr_1fr] uk:gap-1", className)}
      {...rest}
    />
  );
}
