import { type FocusEvent, type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { clamp, decimalsOf, roundToStep } from "../lib/math";

export interface NumberScrubOptions {
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  /** Pointer travel (px) that covers the whole range. Default: the element's width. */
  pixelsPerRange?: number;
}

export const DRAG_THRESHOLD_PX = 3;
/** Shift while dragging: 10× finer. Shift (or Page Up/Down) with keys: 10× bigger steps. */
export const SHIFT_FACTOR = 10;
export const EDIT_HINT = "Enter to type a value";

interface DragState {
  pointerId: number;
  lastX: number;
  travelled: number;
  /** Unrounded value, so slow drags still accumulate between steps. */
  raw: number;
}

/** Value after a scrub of `dx` pixels, unrounded so slow drags accumulate. */
export function scrubValue(
  raw: number,
  dx: number,
  span: number,
  min: number,
  max: number,
  fine: boolean,
): number {
  const speed = fine ? 1 / SHIFT_FACTOR : 1;
  return clamp(raw + (dx / span) * (max - min) * speed, min, max);
}

/**
 * Number editing shared by SliderField, NumberField and ScrubNumber: drag
 * horizontally to scrub, click (or Enter) to type, arrows to nudge, Page
 * Up/Down for big steps, Home/End for min/max, Escape to cancel typing.
 * Spread `targetProps` on the always-mounted focusable element; render an
 * input with `inputProps` next to it (never inside it) while `editing`.
 * A move with no button down means the release was missed: the drag ends there.
 */
export function useNumberScrub<T extends HTMLElement>({
  value,
  min,
  max,
  step = 1,
  disabled = false,
  onChange,
  pixelsPerRange,
}: NumberScrubOptions) {
  const [editing, setEditing] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const drag = useRef<DragState | null>(null);
  const targetRef = useRef<T>(null);
  const editDone = useRef(false);
  const formatted = value.toFixed(decimalsOf(step));

  const commit = (next: number) => {
    const snapped =
      next >= max ? max : next <= min ? min : clamp(roundToStep(next, step, min), min, max);
    if (snapped !== value) onChange(snapped);
  };

  const startEditing = () => {
    editDone.current = false;
    setEditing(true);
  };

  const finishEditing = (text: string | null, refocus: boolean) => {
    if (editDone.current) return;
    editDone.current = true;
    if (text !== null) {
      const parsed = Number.parseFloat(text.replace(",", "."));
      if (Number.isFinite(parsed)) commit(parsed);
    }
    setEditing(false);
    if (refocus) targetRef.current?.focus();
  };

  const endDrag = () => {
    drag.current = null;
    setScrubbing(false);
  };

  const cancelDrag = (event: PointerEvent<T>) => {
    if (drag.current?.pointerId === event.pointerId) endDrag();
  };

  const targetProps = {
    ref: targetRef,
    "aria-description": disabled ? undefined : EDIT_HINT,
    onPointerDown: (event: PointerEvent<T>) => {
      if (disabled || editing || event.button !== 0) return;
      if (drag.current && drag.current.pointerId !== event.pointerId) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      drag.current = { pointerId: event.pointerId, lastX: event.clientX, travelled: 0, raw: value };
    },
    onPointerMove: (event: PointerEvent<T>) => {
      const state = drag.current;
      if (!state || state.pointerId !== event.pointerId) return;
      if (event.buttons === 0) return endDrag();
      const dx = event.clientX - state.lastX;
      state.lastX = event.clientX;
      state.travelled += Math.abs(dx);
      if (state.travelled < DRAG_THRESHOLD_PX) return;
      if (!scrubbing) setScrubbing(true);
      const span = pixelsPerRange ?? (event.currentTarget.offsetWidth || 1);
      state.raw = scrubValue(state.raw, dx, span, min, max, event.shiftKey);
      commit(state.raw);
    },
    onPointerUp: (event: PointerEvent<T>) => {
      const state = drag.current;
      if (!state || state.pointerId !== event.pointerId) return;
      endDrag();
      if (state.travelled < DRAG_THRESHOLD_PX) startEditing();
    },
    onPointerCancel: cancelDrag,
    onLostPointerCapture: cancelDrag,
    onKeyDown: (event: KeyboardEvent<T>) => {
      if (disabled || editing) return;
      const big = step * SHIFT_FACTOR;
      const nudge = event.shiftKey ? big : step;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowUp":
          commit(value + nudge);
          break;
        case "ArrowLeft":
        case "ArrowDown":
          commit(value - nudge);
          break;
        case "PageUp":
          commit(value + big);
          break;
        case "PageDown":
          commit(value - big);
          break;
        case "Home":
          commit(min);
          break;
        case "End":
          commit(max);
          break;
        case "Enter":
          startEditing();
          break;
        default:
          return;
      }
      event.preventDefault();
    },
  };

  const inputProps = {
    defaultValue: formatted,
    inputMode: min < 0 ? ("text" as const) : ("decimal" as const),
    onFocus: (event: FocusEvent<HTMLInputElement>) => event.currentTarget.select(),
    onBlur: (event: FocusEvent<HTMLInputElement>) =>
      finishEditing(event.currentTarget.value, false),
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") finishEditing(event.currentTarget.value, true);
      if (event.key === "Escape") finishEditing(null, true);
      event.stopPropagation();
    },
    onPointerDown: (event: PointerEvent<HTMLInputElement>) => event.stopPropagation(),
  };

  return { editing, scrubbing, formatted, targetProps, inputProps };
}
