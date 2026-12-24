import { type PointerEvent } from "react";
export declare const DRAG_THRESHOLD_PX = 3;
export interface RowDragOptions {
    /** Height of a row, in px. */
    rowHeight: number;
    /** The row in the middle as a press begins, with its fraction, and whether the press stops it. */
    grab: () => {
        at: number;
        gliding: boolean;
    };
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
export declare function useRowDrag<T extends HTMLElement>({ rowHeight, grab, onPress, onDrag, onDrop, onCancel, }: RowDragOptions): {
    dragging: boolean;
    active: () => boolean;
    pointerProps: {
        onPointerDown: (event: PointerEvent<T>) => void;
        onPointerMove: (event: PointerEvent<T>) => void;
        onPointerUp: (event: PointerEvent<T>) => void;
        onPointerCancel: (event: PointerEvent<T>) => void;
        /** A row loses a finger's implicit capture to the column as a drag begins: that is no end. */
        onLostPointerCapture: (event: PointerEvent<T>) => void;
    };
};
