import type { KeyboardEvent } from "react";
import type { RowWindow } from "../hooks/useRowWindow";
import type { DateLocale } from "../lib/dateLocale";
import { type Month } from "../lib/days";
/** A year's name and its three rows of months, and the box that shows them (CalendarMonths.css). */
export declare const YEAR_STEP = 166;
export declare const YEARS_VIEW = 282;
export interface CalendarMonthsProps {
    list: RowWindow;
    /** The month the calendar is on. */
    active: Month;
    /** The first month that can be picked. */
    first: Month;
    locale: DateLocale;
    onKeyDown: (event: KeyboardEvent) => void;
    onFocus: () => void;
    onPick: (month: Month) => void;
}
/**
 * The months of every year, to jump far; drawn around the years in view.
 * A grid by its roles: a real table cannot place its rows one by one.
 */
export declare function CalendarMonths({ list, active, first, locale, onKeyDown, onFocus, onPick, }: CalendarMonthsProps): import("react").JSX.Element;
