import type { DateLocale } from "../lib/dateLocale";
export interface TimeColumnsProps {
    /** Minutes since midnight. */
    value: number;
    /** Times that cannot be picked: gone, or skipped by the clocks. */
    isOff: (minutes: number) => boolean;
    locale: DateLocale;
    onPick: (minutes: number) => void;
}
/** Hours, minutes and, on a 12-hour clock, AM or PM, with the chosen row in a band. */
export declare function TimeColumns({ value, isOff, locale, onPick }: TimeColumnsProps): import("react").JSX.Element;
