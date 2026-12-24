import { type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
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
export declare const DRAG_THRESHOLD_PX = 3;
/** Shift while dragging: 10× finer. Shift (or Page Up/Down) with keys: 10× bigger steps. */
export declare const SHIFT_FACTOR = 10;
export declare const EDIT_HINT = "Enter to type a value";
/** Value after a scrub of `dx` pixels, unrounded so slow drags accumulate. */
export declare function scrubValue(raw: number, dx: number, span: number, min: number, max: number, fine: boolean): number;
/**
 * Number editing shared by SliderField, NumberField and ScrubNumber: drag
 * horizontally to scrub, click (or Enter) to type, arrows to nudge, Page
 * Up/Down for big steps, Home/End for min/max, Escape to cancel typing.
 * Spread `targetProps` on the always-mounted focusable element; render an
 * input with `inputProps` next to it (never inside it) while `editing`.
 * A move with no button down means the release was missed: the drag ends there.
 */
export declare function useNumberScrub<T extends HTMLElement>({ value, min, max, step, disabled, onChange, pixelsPerRange, }: NumberScrubOptions): {
    editing: boolean;
    scrubbing: boolean;
    formatted: string;
    targetProps: {
        ref: import("react").RefObject<T | null>;
        "aria-description": string | undefined;
        onPointerDown: (event: PointerEvent<T>) => void;
        onPointerMove: (event: PointerEvent<T>) => void;
        onPointerUp: (event: PointerEvent<T>) => void;
        onPointerCancel: (event: PointerEvent<T>) => void;
        onLostPointerCapture: (event: PointerEvent<T>) => void;
        onKeyDown: (event: KeyboardEvent<T>) => void;
    };
    inputProps: {
        defaultValue: string;
        inputMode: "decimal" | "text";
        onFocus: (event: FocusEvent<HTMLInputElement>) => void;
        onBlur: (event: FocusEvent<HTMLInputElement>) => void;
        onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
        onPointerDown: (event: PointerEvent<HTMLInputElement>) => void;
    };
};
