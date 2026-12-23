import type { DateLocale } from "../lib/dateLocale";
import { type Day } from "../lib/days";
export interface CalendarProps {
    value: Day | undefined;
    /** The day to have in view: the value, or the one being typed. */
    shown: Day;
    today: Day;
    /** Days before this one are off. */
    min: Day | undefined;
    locale: DateLocale;
    onPick: (day: Day) => void;
    /** The Today button: picks today, and the calendar stays open to show it. */
    onToday: () => void;
}
/** Weeks, or months for a quick jump, that scroll without end under one header. */
export declare function Calendar({ value, shown, today, min, locale, onPick, onToday }: CalendarProps): import("react").JSX.Element;
