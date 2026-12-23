import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { clamp } from "../lib/math";

const ROW_HEIGHT = 36;
/** Two rows show on each side of the chosen one; two more are drawn for the slide. */
const DRAWN = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const SLIDE_ROWS = 2;
/** A wheel event after this pause starts a new gesture: it moves one row at once. */
const NOTCH_PAUSE_MS = 150;

export interface TimeColumnProps {
  /** Accessible name: "Hour". */
  label: string;
  value: number;
  /** The value `offset` rows below the chosen one, undefined past the end of a short column. */
  valueAt: (offset: number) => number | undefined;
  /** How many values there are, at most: how far to look for one that is not off. */
  size: number;
  format: (value: number) => string;
  isOff: (value: number) => boolean;
  onPick: (value: number) => void;
}

/**
 * One scrolling column of a time: the chosen row stays in the middle and the others go round. The
 * wheel, a touch drag and the arrows move by row and skip those that are off; a click picks one.
 */
export function TimeColumn({
  label,
  value,
  valueAt,
  size,
  format,
  isOff,
  onPick,
}: TimeColumnProps) {
  const id = useId();
  const columnRef = useRef<HTMLDivElement>(null);
  const travel = useRef({ px: 0, at: 0 });
  const touch = useRef<number | null>(null);

  /** `turn` is the row the column is slid to; it moves with the value, by the rows between. */
  const [drawn, setDrawn] = useState({ value, valueAt, turn: 0, slides: true });
  if (drawn.value !== value) {
    const rows = DRAWN.find(
      (offset) => Math.abs(offset) <= SLIDE_ROWS && drawn.valueAt(offset) === value,
    );
    const turn = drawn.turn + (rows ?? 0);
    setDrawn({ value, valueAt, turn, slides: rows !== undefined });
  }

  const step = (direction: 1 | -1) => {
    for (let offset = 1; offset < size; offset += 1) {
      const next = valueAt(offset * direction);
      if (next === undefined) return;
      if (!isOff(next)) return onPick(next);
    }
  };

  const scroll = (px: number) => {
    travel.current.px += px;
    if (Math.abs(travel.current.px) < ROW_HEIGHT) return;
    const direction = travel.current.px > 0 ? 1 : -1;
    travel.current.px -= direction * ROW_HEIGHT;
    step(direction);
  };

  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    if (event.deltaY === 0) return;
    const direction = Math.sign(event.deltaY);
    const fresh = event.timeStamp - travel.current.at > NOTCH_PAUSE_MS;
    if (fresh) travel.current.px = 0;
    travel.current.at = event.timeStamp;
    const px = event.deltaMode === 0 ? event.deltaY : direction * ROW_HEIGHT;
    scroll(fresh ? direction * ROW_HEIGHT : clamp(px, -ROW_HEIGHT, ROW_HEIGHT));
  };

  /** React's own wheel events cannot hold the page still. */
  const latestWheel = useRef(onWheel);
  useEffect(() => {
    latestWheel.current = onWheel;
  });
  useEffect(() => {
    const column = columnRef.current;
    const listener = (event: WheelEvent) => latestWheel.current(event);
    column?.addEventListener("wheel", listener, { passive: false });
    return () => column?.removeEventListener("wheel", listener);
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    step(event.key === "ArrowDown" ? 1 : -1);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse") return;
    touch.current = event.clientY;
    travel.current.px = 0;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (touch.current === null) return;
    const px = touch.current - event.clientY;
    if (Math.abs(px) > 3) event.currentTarget.setPointerCapture?.(event.pointerId);
    else return;
    touch.current = event.clientY;
    scroll(px);
  };

  const endTouch = () => {
    touch.current = null;
  };

  return (
    <div
      ref={columnRef}
      className="uk-time__column"
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${drawn.turn}`}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endTouch}
      onPointerCancel={endTouch}
    >
      <div
        role="presentation"
        className="uk-time__strip"
        data-slides={drawn.slides || undefined}
        style={{ transform: `translateY(${-drawn.turn * ROW_HEIGHT}px)` }}
      >
        {DRAWN.map((offset) => {
          const row = valueAt(offset);
          if (row === undefined) return null;
          const turn = drawn.turn + offset;
          const off = isOff(row);
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the column has the keys (aria-activedescendant)
            // biome-ignore lint/a11y/useFocusableInteractive: rows stay unfocusable; the column has the focus
            <div
              key={turn}
              id={`${id}-${turn}`}
              role="option"
              className="uk-time__row"
              aria-selected={offset === 0}
              aria-disabled={off || undefined}
              data-near={Math.abs(offset) === 1 || undefined}
              style={{ top: turn * ROW_HEIGHT }}
              onClick={off || offset === 0 ? undefined : () => onPick(row)}
            >
              {format(row)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
