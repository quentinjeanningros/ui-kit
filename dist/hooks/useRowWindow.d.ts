export interface RowWindowOptions {
    /** Height of a row with its gap, in px. */
    step: number;
    /** Height of the scrolling box, in px. */
    view: number;
    /** The row at the top when the list first shows. */
    start: number;
}
/**
 * A long list that only draws the rows around the ones in view. The box's content is as tall as
 * the whole list and each drawn row sits at `row * step`. `scroll-behavior` in the CSS decides
 * whether the moves are smooth.
 */
export declare function useRowWindow({ step, view, start }: RowWindowOptions): {
    ref: (node: HTMLDivElement | null) => void;
    /** The row in the middle of the box. */
    middle: number;
    rows: number[];
    /** The row a running move is going to, so that quick presses add up. */
    goal: import("react").RefObject<number | null>;
    onScroll: () => void;
    /** The user's own scroll ends a running move. */
    onWheel: () => void;
    /** For a box about to mount: the row it opens on. */
    startAt: (row: number) => void;
    /** Moves a row to the top of the box. */
    moveTo: (row: number) => void;
    /** Scrolls just enough to have the row in view, with one more row around it. */
    reveal: (row: number) => void;
    /** Whether the row is whole in the box, once a running move is over. */
    shows: (row: number) => boolean;
};
export type RowWindow = ReturnType<typeof useRowWindow>;
