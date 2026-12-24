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
 * wheel and the arrows move by row and skip those that are off; a click picks one. A drag moves the
 * column freely, and the value once let go: the nearest that is not off to where it glides.
 * A row's own click counts only without a pointer (detail 0), as from a screen reader: useRowDrag
 * reports the others.
 */
export declare function TimeColumn({ label, value, valueAt, size, format, isOff, onPick, }: TimeColumnProps): import("react").JSX.Element;
