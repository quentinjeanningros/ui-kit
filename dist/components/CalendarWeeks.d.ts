import type { KeyboardEvent } from "react";
import type { RowWindow } from "../hooks/useRowWindow";
import type { DateLocale } from "../lib/dateLocale";
import { type Day, type Month } from "../lib/days";
/** A 36px day and its 2px gap; the box shows six weeks and a half (CalendarWeeks.css). */
export declare const WEEK_STEP = 38;
export declare const WEEKS_VIEW = 250;
export interface CalendarWeeksProps {
    list: RowWindow;
    title: string;
    /** The first day of row 0. */
    origin: Day;
    /** The month in view, drawn brighter. */
    month: Month;
    value: Day | undefined;
    /** The day the keyboard is on. */
    active: Day;
    activeRow: number;
    today: Day;
    /** The first day that can be picked. */
    first: Day;
    locale: DateLocale;
    onKeyDown: (event: KeyboardEvent) => void;
    onFocus: () => void;
    onPick: (day: Day) => void;
}
/**
 * The days, drawn a few weeks around the ones in view, and the week of the keyboard's day.
 * A grid by its roles: a real table cannot place its rows one by one.
 */
export declare function CalendarWeeks({ list, title, origin, month, value, active, activeRow, today, first, locale, onKeyDown, onFocus, onPick, }: CalendarWeeksProps): import("react").JSX.Element;
