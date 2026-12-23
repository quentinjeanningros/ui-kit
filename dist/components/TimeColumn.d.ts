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
export declare function TimeColumn({ label, value, valueAt, size, format, isOff, onPick, }: TimeColumnProps): import("react").JSX.Element;
