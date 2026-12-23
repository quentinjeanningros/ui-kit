import { useCallback, useRef, useState } from "react";

export interface RowWindowOptions {
  /** Height of a row with its gap, in px. */
  step: number;
  /** Height of the scrolling box, in px. */
  view: number;
  /** The row at the top when the list first shows. */
  start: number;
}

const EXTRA_ROWS = 2;

/**
 * A long list that only draws the rows around the ones in view. The box's content is as tall as
 * the whole list and each drawn row sits at `row * step`. `scroll-behavior` in the CSS decides
 * whether the moves are smooth.
 */
export function useRowWindow({ step, view, start }: RowWindowOptions) {
  const [middle, setMiddle] = useState(() => start + Math.floor(view / 2 / step));
  const box = useRef<HTMLDivElement | null>(null);
  const first = useRef(start);
  const goal = useRef<number | null>(null);
  const reach = Math.ceil(view / 2 / step) + EXTRA_ROWS;

  /** Sets the first position without a scroll animation, whenever the box mounts. */
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      box.current = node;
      node?.scrollTo({ top: first.current * step, behavior: "instant" });
    },
    [step],
  );

  const scrollTo = (top: number) => box.current?.scrollTo({ top });

  return {
    ref,
    /** The row in the middle of the box. */
    middle,
    rows: Array.from({ length: reach * 2 + 1 }, (_, index) => middle - reach + index),
    /** The row a running move is going to, so that quick presses add up. */
    goal,
    onScroll: () => {
      const top = box.current?.scrollTop ?? 0;
      setMiddle(Math.floor((top + view / 2) / step));
      if (goal.current !== null && Math.abs(top - goal.current * step) < 1) goal.current = null;
    },
    /** The user's own scroll ends a running move. */
    onWheel: () => {
      goal.current = null;
    },
    /** For a box about to mount: the row it opens on. */
    startAt: (row: number) => {
      first.current = row;
      setMiddle(row + Math.floor(view / 2 / step));
    },
    /** Moves a row to the top of the box. */
    moveTo: (row: number) => {
      goal.current = row;
      scrollTo(row * step);
    },
    /** Scrolls just enough to have the row in view, with one more row around it. */
    reveal: (row: number) => {
      const top = box.current?.scrollTop ?? 0;
      const next = Math.min(Math.max(top, (row + 2) * step - view), (row - 1) * step);
      goal.current = null;
      if (next !== top) scrollTo(next);
    },
    /** Whether the row is whole in the box, once a running move is over. */
    shows: (row: number) => {
      const top = goal.current === null ? (box.current?.scrollTop ?? 0) : goal.current * step;
      return row * step >= top - 1 && (row + 1) * step <= top + view + 1;
    },
  };
}

export type RowWindow = ReturnType<typeof useRowWindow>;
