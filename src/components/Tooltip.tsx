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
}

export interface TooltipProps extends TooltipOptions {
  /** One element that takes a ref, e.g. a button. */
  children: ReactElement<{ ref?: Ref<HTMLElement>; "aria-describedby"?: string }>;
}

interface Shown {
  id: string;
  closing: boolean;
  instant: boolean;
}

let shown: Shown | null = null;
let warm = false;
let keyboard = false;
let coolTimer: ReturnType<typeof setTimeout> | undefined;
let exitTimer: ReturnType<typeof setTimeout> | undefined;
let layer: HTMLElement | null = null;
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

function reducedMotion(): boolean {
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

let watchingInput = false;

/** Keyboard focus shows a tooltip, pointer focus does not, as with :focus-visible. */
function watchInput() {
  if (watchingInput) return;
  watchingInput = true;
  document.addEventListener("keydown", () => (keyboard = true), true);
  document.addEventListener("pointerdown", () => (keyboard = false), true);
}

/** The one element every tooltip is portalled into. */
function tooltipLayer(): HTMLElement {
  if (!layer?.isConnected) {
    layer = document.createElement("div");
    layer.className = "uk-tooltip-layer";
    document.body.append(layer);
  }
  return layer;
}

/**
 * Tooltip behaviour for a custom trigger: put `ref` on the element, `describedBy` in its
 * `aria-describedby` and render `tooltip` anywhere. Shows after a wait on hover and at once on
 * keyboard focus; hides on leave, blur, press, scroll and Escape; never shows for touch.
 */
export function useTooltip<T extends HTMLElement = HTMLElement>({
  label,
  shortcut,
  placement = "top",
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
  const enabled = label !== "";

  useEffect(() => {
    if (!element || !enabled) return;
    watchInput();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (!suppressed.current) open(id);
    };
    const hide = () => {
      clearTimeout(timer);
      close(id);
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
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
    const onFocus = () => {
      if (keyboard) show();
    };
    const onBlur = () => {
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
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      suppressed.current = true;
      close(id);
    };
    const onScroll = () => close(id);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [isOpen, id]);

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
          tooltipLayer(),
        )
      : null;

  return { ref: setElement, describedBy: mine ? tipId : undefined, tooltip };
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the text changes
  useLayoutEffect(() => {
    const bubble = ref.current;
    const text = labelRef.current;
    if (!bubble || !text) return;
    const wrap = text.offsetHeight > Number.parseFloat(getComputedStyle(text).lineHeight) * 1.5;
    bubble.toggleAttribute("data-wrap", wrap);
    const box = bubble.getBoundingClientRect();
    const placed = placeFloating(
      anchor.getBoundingClientRect(),
      { width: box.width, height: box.height },
      placement,
      { width: window.innerWidth, height: window.innerHeight },
      GAP,
      MARGIN,
    );
    setLayout({ ...placed, wrap });
  }, [anchor, label, shortcut, placement]);

  return (
    <div
      ref={ref}
      id={id}
      role="tooltip"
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
export function Tooltip({ children, ...options }: TooltipProps) {
  const { ref, describedBy, tooltip } = useTooltip(options);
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
