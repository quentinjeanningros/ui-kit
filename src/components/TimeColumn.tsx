import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useRowDrag } from "../hooks/useRowDrag";
import { clamp } from "../lib/math";
import { reducedMotion } from "../lib/reducedMotion";

const ROW_HEIGHT = 36;
/** Two rows show on each side of the chosen one; two more are drawn for the slide. */
const DRAWN_ROWS = 4;
const NEAR = [0, -1, 1, -2, 2];
/** A wheel event after this pause starts a new gesture: it moves one row at once. */
const NOTCH_PAUSE_MS = 150;
/**
 * A dropped column goes on for as far as its speed covers in this time. The glide takes 400ms and
 * its curve starts 4 times faster than its average, so it starts at the speed of the pointer.
 */
const GLIDE_MS = 100;
const MAX_GLIDE_ROWS = 8;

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

interface Drawn {
  value: number;
  valueAt: TimeColumnProps["valueAt"];
  /** The row of the value; it moves with it, by the rows between. */
  turn: number;
  /** The row in the middle during a drag, and where a glide left from: rows are drawn from there. */
  at: number;
  /** The rows to the value a drag was dropped on, until it is taken. */
  drop?: number;
  slides?: "step" | "glide";
}

/** The rows from the old value to the new one, if near enough to slide. */
function rowsTo(value: number, { valueAt, drop }: Drawn): number | undefined {
  const near = drop === undefined ? NEAR : [drop, ...NEAR];
  return near.find((offset) => valueAt(offset) === value);
}

/** How far a strip is slid right now, in rows, even in the middle of a transition. */
function slidRows(strip: HTMLElement): number {
  const y = getComputedStyle(strip).transform.split(/[(,]/).at(-1) ?? "";
  return -(Number.parseFloat(y) || 0) / ROW_HEIGHT;
}

/**
 * One scrolling column of a time: the chosen row stays in the middle and the others go round. The
 * wheel and the arrows move by row and skip those that are off; a click picks one. A drag moves the
 * column freely, and the value once let go: the nearest that is not off to where it glides.
 * A row's own click counts only without a pointer (detail 0), as from a screen reader: useRowDrag
 * reports the others.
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
  const stripRef = useRef<HTMLDivElement>(null);
  const travel = useRef({ px: 0, at: 0 });

  const [drawn, setDrawn] = useState<Drawn>({ value, valueAt, turn: 0, at: 0 });
  if (drawn.value !== value) {
    const rows = rowsTo(value, drawn);
    const turn = drawn.turn + (rows ?? 0);
    setDrawn({
      value,
      valueAt,
      turn,
      at: drawn.at === drawn.turn || rows === undefined ? turn : drawn.at,
      slides: rows === undefined ? undefined : rows === drawn.drop ? "glide" : "step",
    });
  }

  const pick = (offset: number) => {
    const picked = valueAt(offset);
    if (offset !== 0 && picked !== undefined && !isOff(picked)) onPick(picked);
  };

  /** The rows to the closest value in time that is not off: never past midnight or the hour. */
  const nearest = (rows: number) => {
    const middle = Math.round(rows);
    const landed = valueAt(middle) ?? value;
    const side = rows < middle ? -1 : 1;
    for (let away = 0; away <= size; away += 1) {
      for (const direction of [side, -side]) {
        const candidate = valueAt(middle + away * direction);
        if (candidate === undefined || isOff(candidate)) continue;
        if ((candidate - landed) * direction >= 0) return middle + away * direction;
      }
    }
    return 0;
  };

  /** A column that does not go round stops at its ends. */
  const within = (at: number) => {
    if (valueAt(size) !== undefined) return at;
    const rows = at - drawn.turn;
    const next = valueAt(Math.sign(rows));
    return next === undefined ? drawn.turn : drawn.turn + clamp(rows, 1 - size, size - 1);
  };

  const { dragging, active, pointerProps } = useRowDrag<HTMLDivElement>({
    rowHeight: ROW_HEIGHT,
    grab: () => {
      const at = stripRef.current ? slidRows(stripRef.current) : drawn.turn;
      return { at, gliding: drawn.slides === "glide" && Math.abs(at - drawn.turn) > 0.01 };
    },
    onPress: (target) => {
      const row = target instanceof Element && target.closest<HTMLElement>("[data-turn]");
      if (row) pick(Number(row.dataset.turn) - drawn.turn);
    },
    onDrag: (at) => setDrawn((current) => ({ ...current, at: within(at) })),
    onDrop: (at, speed) => {
      const still = reducedMotion();
      const glide = still ? 0 : clamp(speed * GLIDE_MS, -MAX_GLIDE_ROWS, MAX_GLIDE_ROWS);
      const from = within(at);
      const drop = nearest(within(from + glide) - drawn.turn);
      const picked = valueAt(drop);
      const same = picked === value;
      const turn = same ? drawn.turn + drop : drawn.turn;
      setDrawn({
        value,
        valueAt,
        turn,
        at: still ? turn : from,
        drop: same ? undefined : drop,
        slides: "glide",
      });
      if (picked !== undefined && !same) onPick(picked);
    },
    onCancel: () => {
      const still = reducedMotion();
      setDrawn((current) => ({
        ...current,
        at: still ? current.turn : current.at,
        slides: "glide",
      }));
    },
  });

  /** A slide that ended, or was cut by reduced motion, not one replaced by the next. */
  const settle = () => {
    const strip = stripRef.current;
    if (!strip || Math.abs(slidRows(strip) - drawn.turn) > 0.01) return;
    setDrawn((current) => ({ ...current, at: current.turn }));
  };

  const step = (direction: 1 | -1) => {
    for (let offset = 1; offset <= size; offset += 1) {
      const next = valueAt(offset * direction);
      if (next === undefined || next === value) return;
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
    if (event.deltaY === 0 || active()) return;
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
    if (!active()) step(event.key === "ArrowDown" ? 1 : -1);
  };

  const middle = dragging ? Math.round(drawn.at) : drawn.turn;
  const firstRow = Math.min(drawn.turn, Math.floor(drawn.at)) - DRAWN_ROWS;
  const lastRow = Math.max(drawn.turn, Math.ceil(drawn.at)) + DRAWN_ROWS;
  const turns = Array.from({ length: lastRow - firstRow + 1 }, (_, index) => firstRow + index);

  return (
    <div
      ref={columnRef}
      className="uk-time__column"
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${drawn.turn}`}
      onKeyDown={onKeyDown}
      data-dragging={dragging || undefined}
      {...pointerProps}
    >
      <div
        ref={stripRef}
        role="presentation"
        className="uk-time__strip"
        data-slides={dragging ? undefined : drawn.slides}
        style={{ transform: `translateY(${-(dragging ? drawn.at : drawn.turn) * ROW_HEIGHT}px)` }}
        onTransitionEnd={settle}
        onTransitionCancel={settle}
      >
        {turns.map((turn) => {
          const offset = turn - drawn.turn;
          const row = valueAt(offset);
          if (row === undefined) return null;
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the column has the keys (aria-activedescendant)
            // biome-ignore lint/a11y/useFocusableInteractive: rows stay unfocusable; the column has the focus
            <div
              key={turn}
              id={`${id}-${turn}`}
              role="option"
              className="uk-time__row"
              aria-selected={offset === 0}
              aria-disabled={isOff(row) || undefined}
              data-turn={turn}
              data-middle={turn === middle || undefined}
              data-near={Math.abs(turn - middle) === 1 || undefined}
              style={{ top: turn * ROW_HEIGHT }}
              onClick={({ detail }) => detail === 0 && pick(offset)}
            >
              {format(row)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
