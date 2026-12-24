import { type PointerEvent, useRef, useState } from "react";

export const DRAG_THRESHOLD_PX = 3;
/** The speed of a release is measured over this last moment, so a pause before it means none. */
const SPEED_MS = 100;

interface DragState {
  pointerId: number;
  startY: number;
  pressed: EventTarget;
  /** Where the rows were when pressed. */
  startAt: number;
  moved: boolean;
  trail: { y: number; time: number }[];
}

export interface RowDragOptions {
  /** Height of a row, in px. */
  rowHeight: number;
  /** The row in the middle as a press begins, with its fraction, and whether the press stops it. */
  grab: () => { at: number; gliding: boolean };
  /** Pressed and released in place. */
  onPress: (target: EventTarget) => void;
  /** The row now in the middle, with its fraction. */
  onDrag: (at: number) => void;
  /** Let go at a row, at a speed in rows per ms. */
  onDrop: (at: number, speed: number) => void;
  onCancel: () => void;
}

/**
 * Rows pulled up and down by the mouse, a finger or a pen. The pointer is captured from the press,
 * so a quick move cannot leave the column; the browser then aims the click at the column, not at
 * the row, which is why a press in place comes through `onPress`. A move with no button down means
 * the release was missed, as when a context menu opens over the press: the drag is cancelled.
 */
export function useRowDrag<T extends HTMLElement>({
  rowHeight,
  grab,
  onPress,
  onDrag,
  onDrop,
  onCancel,
}: RowDragOptions) {
  const [dragging, setDragging] = useState(false);
  const drag = useRef<DragState | null>(null);

  const rowAt = (state: DragState, y: number) => state.startAt + (state.startY - y) / rowHeight;

  const end = () => {
    drag.current = null;
    setDragging(false);
  };

  const cancel = (event: PointerEvent<T>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    end();
    onCancel();
  };

  const pointerProps = {
    onPointerDown: (event: PointerEvent<T>) => {
      if (event.button !== 0 || drag.current) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const { at, gliding } = grab();
      drag.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        pressed: event.target,
        startAt: at,
        moved: gliding,
        trail: [{ y: event.clientY, time: event.timeStamp }],
      };
      if (!gliding) return;
      setDragging(true);
      onDrag(at);
    },
    onPointerMove: (event: PointerEvent<T>) => {
      const state = drag.current;
      if (state?.pointerId !== event.pointerId) return;
      if (event.buttons === 0) return cancel(event);
      if (!state.moved && Math.abs(event.clientY - state.startY) < DRAG_THRESHOLD_PX) return;
      state.moved = true;
      state.trail = state.trail.filter(({ time }) => event.timeStamp - time <= SPEED_MS);
      state.trail.push({ y: event.clientY, time: event.timeStamp });
      setDragging(true);
      onDrag(rowAt(state, event.clientY));
    },
    onPointerUp: (event: PointerEvent<T>) => {
      const state = drag.current;
      if (state?.pointerId !== event.pointerId) return;
      end();
      if (!state.moved) return onPress(state.pressed);
      const from = state.trail.find(({ time }) => event.timeStamp - time <= SPEED_MS);
      const elapsed = from ? event.timeStamp - from.time : 0;
      const speed = from && elapsed > 0 ? (from.y - event.clientY) / rowHeight / elapsed : 0;
      onDrop(rowAt(state, event.clientY), speed);
    },
    onPointerCancel: cancel,
    /** A row loses a finger's implicit capture to the column as a drag begins: that is no end. */
    onLostPointerCapture: (event: PointerEvent<T>) => {
      if (event.target === event.currentTarget) cancel(event);
    },
  };

  return { dragging, active: () => drag.current !== null, pointerProps };
}
