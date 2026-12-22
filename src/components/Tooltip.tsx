import {
  cloneElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { joinIds, mergeRefs } from "../lib/merge";
import { type Placed, placeFloating, type TooltipPlacement } from "../lib/placement";

/** First hover waits this long. */
export const TOOLTIP_DELAY = 400;
/** For this long after a tooltip hides, the next one shows at once. */
export const TOOLTIP_GRACE = 300;
/** The hide fade. */
const EXIT = 80;
/** From the trigger, and from the window edge. */
const GAP = 6;
const MARGIN = 8;

export interface TooltipOptions {
  /** The text shown. An empty label shows nothing. */
  label: string;
  /** Keys shown after the label in mono, e.g. "Ctrl D". */
  shortcut?: string;
  /** Preferred side; flips when there is no room. Default "top". */
  placement?: TooltipPlacement;
  /**
   * The trigger's accessible name, when known. A label that only repeats it is still shown but
   * left out of aria-describedby, so screen readers do not read it twice.
   */
  name?: string;
}

export interface TooltipProps extends TooltipOptions {
  /** One element that takes a ref, e.g. a button. Its aria-label or text is the default name. */
  children: ReactElement<{
    ref?: Ref<HTMLElement>;
    "aria-describedby"?: string;
    "aria-label"?: string;
    children?: ReactNode;
  }>;
}

interface Shown {
  id: string;
  closing: boolean;
  instant: boolean;
}

let shown: Shown | null = null;
let warm = false;
let coolTimer: ReturnType<typeof setTimeout> | undefined;
let exitTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: Shown | null) {
  shown = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const snapshot = () => shown;
const serverSnapshot = () => null;

/** The root's data-motion ("full" or "reduced") wins over the system setting. */
function reducedMotion(): boolean {
  const { motion } = document.documentElement.dataset;
  if (motion === "full") return false;
  if (motion === "reduced") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function open(id: string) {
  clearTimeout(coolTimer);
  clearTimeout(exitTimer);
  set({ id, closing: false, instant: warm || reducedMotion() });
  warm = true;
}

function close(id: string, now = false) {
  if (shown?.id !== id || (shown.closing && !now)) return;
  clearTimeout(coolTimer);
  coolTimer = setTimeout(() => {
    warm = false;
  }, TOOLTIP_GRACE);
  if (now || reducedMotion()) {
    clearTimeout(exitTimer);
    set(null);
    return;
  }
  set({ ...shown, closing: true });
  exitTimer = setTimeout(() => set(null), EXIT);
}

/** The one element in the trigger's document that every tooltip is portalled into. */
function tooltipLayer(doc: Document): HTMLElement {
  let layer = doc.body.querySelector<HTMLElement>(":scope > .uk-tooltip-layer");
  if (!layer) {
    layer = doc.createElement("div");
    layer.className = "uk-tooltip-layer uk:contents";
    doc.body.append(layer);
  }
  return layer;
}

const normalise = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** The name an element gets from its aria-label or its plain text children. */
export function nameOf(ariaLabel: string | undefined, children: ReactNode): string | undefined {
  return ariaLabel ?? (typeof children === "string" ? children : undefined);
}

/**
 * Tooltip behaviour for a custom trigger: put `ref` on the element, `describedBy` in its
 * `aria-describedby` and render `tooltip` anywhere. Shows after a wait on hover and at once on
 * keyboard focus (when the focus ring shows); hides on leave, blur, press, scroll, resize and
 * Escape; never shows for touch.
 */
export function useTooltip<T extends HTMLElement = HTMLElement>({
  label,
  shortcut,
  placement = "top",
  name,
}: TooltipOptions): {
  ref: RefCallback<T>;
  describedBy: string | undefined;
  tooltip: ReactNode;
} {
  const id = useId();
  const [element, setElement] = useState<T | null>(null);
  const current = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const mine = current?.id === id ? current : null;
  const isOpen = mine !== null && !mine.closing;
  const suppressed = useRef(false);
  const enabled = label.trim() !== "";
  const describes = name === undefined || normalise(name) !== normalise(label);

  useEffect(() => {
    if (!element || !enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let windowLeft = false;
    const show = () => {
      if (!suppressed.current) open(id);
    };
    const hide = () => {
      clearTimeout(timer);
      close(id);
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      clearTimeout(timer);
      if (warm) show();
      else timer = setTimeout(show, TOOLTIP_DELAY);
    };
    const onLeave = () => {
      suppressed.current = false;
      hide();
    };
    const onDown = () => {
      suppressed.current = true;
      hide();
    };
    const onFocus = (event: FocusEvent) => {
      const windowBack = windowLeft && event.relatedTarget === null;
      windowLeft = false;
      if (!windowBack && element.matches(":focus-visible")) show();
    };
    const onBlur = () => {
      windowLeft = element.ownerDocument.activeElement === element;
      suppressed.current = false;
      hide();
    };
    element.addEventListener("pointerenter", onEnter);
    element.addEventListener("pointerleave", onLeave);
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("focus", onFocus);
    element.addEventListener("blur", onBlur);
    return () => {
      clearTimeout(timer);
      element.removeEventListener("pointerenter", onEnter);
      element.removeEventListener("pointerleave", onLeave);
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("focus", onFocus);
      element.removeEventListener("blur", onBlur);
      close(id, true);
    };
  }, [element, enabled, id]);

  useEffect(() => {
    if (!isOpen || !element) return;
    const view = element.ownerDocument.defaultView ?? window;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      suppressed.current = true;
      close(id);
    };
    const onScroll = (event: Event) => {
      if ((event.target as Node | null)?.contains(element)) close(id);
    };
    const onResize = () => close(id);
    view.addEventListener("keydown", onKey, true);
    view.addEventListener("scroll", onScroll, true);
    view.addEventListener("resize", onResize);
    return () => {
      view.removeEventListener("keydown", onKey, true);
      view.removeEventListener("scroll", onScroll, true);
      view.removeEventListener("resize", onResize);
    };
  }, [isOpen, id, element]);

  const tipId = `${id}tooltip`;
  const tooltip =
    mine && element && enabled
      ? createPortal(
          <Bubble
            id={tipId}
            anchor={element}
            label={label}
            shortcut={shortcut}
            placement={placement}
            closing={mine.closing}
            instant={mine.instant}
          />,
          tooltipLayer(element.ownerDocument),
        )
      : null;

  return { ref: setElement, describedBy: mine && describes ? tipId : undefined, tooltip };
}

interface BubbleProps {
  id: string;
  anchor: HTMLElement;
  label: string;
  shortcut: string | undefined;
  placement: TooltipPlacement;
  closing: boolean;
  instant: boolean;
}

function Bubble({ id, anchor, label, shortcut, placement, closing, instant }: BubbleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [layout, setLayout] = useState<(Placed & { wrap: boolean }) | null>(null);

  useLayoutEffect(() => ref.current?.showPopover?.(), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the text changes
  useLayoutEffect(() => {
    const bubble = ref.current;
    const text = labelRef.current;
    if (!bubble || !text || closing) return;
    const wrap = text.offsetHeight > Number.parseFloat(getComputedStyle(text).lineHeight) * 1.5;
    bubble.toggleAttribute("data-wrap", wrap);
    const box = bubble.getBoundingClientRect();
    const root = anchor.ownerDocument.documentElement;
    const placed = placeFloating(
      anchor.getBoundingClientRect(),
      { width: box.width, height: box.height },
      placement,
      { width: root.clientWidth, height: root.clientHeight },
      GAP,
      MARGIN,
    );
    setLayout({ ...placed, wrap });
  }, [anchor, label, shortcut, placement, closing]);

  return (
    <div
      ref={ref}
      id={id}
      role="tooltip"
      popover="manual"
      dir={anchor.closest("[dir]")?.getAttribute("dir") ?? undefined}
      className="uk-tooltip"
      data-placement={layout?.placement ?? placement}
      data-state={closing ? "closed" : "open"}
      data-instant={instant || undefined}
      data-wrap={layout?.wrap || undefined}
      style={{ left: layout?.left ?? 0, top: layout?.top ?? 0 }}
    >
      <span ref={labelRef} className="uk-tooltip__label uk:min-w-0 uk:wrap-anywhere">
        {label}
      </span>
      {shortcut && (
        <kbd className="uk-tooltip__shortcut uk:shrink-0 uk:font-mono uk:text-2xs uk:text-text-muted uk:whitespace-nowrap">
          {shortcut}
        </kbd>
      )}
    </div>
  );
}

/**
 * A small name tag for a control, often an icon-only one, with an optional shortcut:
 * `<Tooltip label="Duplicate" shortcut="Ctrl D"><button …/></Tooltip>`.
 */
export function Tooltip({ children, name, ...options }: TooltipProps) {
  const { ref, describedBy, tooltip } = useTooltip({
    ...options,
    name: name ?? nameOf(children.props["aria-label"], children.props.children),
  });
  const childRef = children.props.ref;
  const merged = useMemo(() => mergeRefs(ref, childRef), [ref, childRef]);
  return (
    <>
      {cloneElement(children, {
        ref: merged,
        "aria-describedby": joinIds(children.props["aria-describedby"], describedBy),
      })}
      {tooltip}
    </>
  );
}
