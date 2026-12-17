import {
  type CSSProperties,
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useDismiss } from "../hooks/useDismiss";
import { cx } from "../lib/cx";
import { type PanelAlign, type PanelSide, type PlacedPanel, placePanel } from "../lib/placement";
import { Panel } from "./Panel";

export type PopoverPlacement = "bottom-start" | "bottom-end" | "top";

export interface PopoverTriggerProps {
  ref: RefObject<HTMLButtonElement | null>;
  "aria-expanded": boolean;
  "aria-haspopup": "menu" | "dialog";
  "aria-controls": string | undefined;
  onClick: () => void;
}

export interface PopoverProps {
  /** Renders the button that opens the popover; spread the props on it. */
  trigger: (props: PopoverTriggerProps) => ReactNode;
  /** Small title at the top; also the panel's accessible name. */
  title?: string;
  /** "menu" when the content is a Menu, so assistive tech announces it. */
  kind?: "menu" | "dialog";
  placement?: PopoverPlacement;
  /** Panel width in px. Default 260. */
  width?: number;
  className?: string;
  children: ReactNode;
}

/** From the anchor, and from the window edge. */
const GAP = 8;
const MARGIN = 8;

const PLACEMENTS: Record<PopoverPlacement, [PanelSide, PanelAlign]> = {
  "bottom-start": ["bottom", "start"],
  "bottom-end": ["bottom", "end"],
  top: ["top", "center"],
};

function samePlacement(a: PlacedPanel | null, b: PlacedPanel): boolean {
  return (
    a !== null &&
    a.side === b.side &&
    a.left === b.left &&
    a.top === b.top &&
    a.originX === b.originX &&
    a.originY === b.originY
  );
}

const PopoverContext = createContext<(() => void) | null>(null);

/** Closes the popover the component is in (no-op outside one). */
export function usePopoverClose(): () => void {
  return useContext(PopoverContext) ?? noop;
}

function noop() {}

const FOCUSABLE =
  '[role="menuitem"]:not(:disabled), button:not(:disabled), input, select, textarea, [tabindex="0"]';

/**
 * A button that opens a floating panel next to it. Closes on outside press,
 * Escape, or a MenuItem pick; focus moves into the panel on open and back to
 * the trigger on close.
 */
export function Popover({
  trigger,
  title,
  kind = "dialog",
  placement = "bottom-start",
  width,
  className,
  children,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [placed, setPlaced] = useState<PlacedPanel | null>(null);

  const close = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    setOpen(false);
  }, []);
  useDismiss(anchorRef, close, open);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!open || !anchor || !panel) return;
    const view = anchor.ownerDocument.defaultView ?? window;
    const place = () => {
      const from = anchor.getBoundingClientRect();
      const root = anchor.ownerDocument.documentElement;
      const [side, align] = PLACEMENTS[placement];
      const next = placePanel(
        from,
        { width: panel.offsetWidth, height: panel.offsetHeight },
        side,
        align,
        { width: root.clientWidth, height: root.clientHeight },
        GAP,
        MARGIN,
      );
      const relative = { ...next, left: next.left - from.left, top: next.top - from.top };
      setPlaced((current) => (samePlacement(current, relative) ? current : relative));
    };
    place();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    observer?.observe(panel);
    observer?.observe(anchor);
    view.addEventListener("resize", place);
    view.addEventListener("scroll", place, true);
    return () => {
      observer?.disconnect();
      view.removeEventListener("resize", place);
      view.removeEventListener("scroll", place, true);
    };
  }, [open, placement]);

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  }, [open]);

  return (
    <div ref={anchorRef} className={cx("uk-popover uk:relative uk:inline-flex", className)}>
      {trigger({
        ref: triggerRef,
        "aria-expanded": open,
        "aria-haspopup": kind,
        "aria-controls": open ? panelId : undefined,
        onClick: () => setOpen((current) => !current),
      })}
      {open && (
        <Panel
          ref={panelRef}
          raised
          id={panelId}
          className="uk-popover__panel"
          data-placement={placement}
          data-side={placed?.side ?? PLACEMENTS[placement][0]}
          role={kind === "dialog" ? "dialog" : undefined}
          aria-label={kind === "dialog" ? title : undefined}
          style={
            {
              "--uk-popover-width": width ? `${width}px` : undefined,
              left: placed?.left,
              top: placed?.top,
              transformOrigin: placed ? `${placed.originX}px ${placed.originY}px` : undefined,
            } as CSSProperties
          }
        >
          {title && <p className="uk-popover__title">{title}</p>}
          <PopoverContext value={close}>{children}</PopoverContext>
        </Panel>
      )}
    </div>
  );
}
