import { type Day } from "./days";
export interface DateLocaleOptions {
    /** BCP 47 tag, e.g. "fr-CH". Default: the browser's language. */
    locale?: string;
    /** First day of the week, 0 for Sunday to 6. Default: the locale's, Monday if unknown. */
    weekStart?: number;
    /** 12 for AM/PM, 24 for a 24-hour clock. Default: the locale's. */
    hours?: 12 | 24;
}
/** Everything the date and time controls take from the language and region. */
export interface DateLocale {
    weekStart: number;
    hours: 12 | 24;
    /** The order numbers are typed in: 24 12 or 12 24. */
    dayFirst: boolean;
    /** Long names, January first. */
    months: readonly string[];
    shortMonths: readonly string[];
    /** Long names, Sunday first. */
    weekdays: readonly string[];
    shortWeekdays: readonly string[];
    /** The words for yesterday, today and tomorrow. */
    near: readonly [string, string, string];
    /** "Today" */
    today: string;
    /** The words for the two halves of the day. */
    halves: readonly [string, string];
    /** "Thu 24 Dec 2026" */
    day(day: Day): string;
    /** "Thursday 24 December 2026" */
    longDay(day: Day): string;
    /** "December 2026" */
    monthYear(day: Day): string;
    /** "08:00" or "8:00 AM" */
    time(minutes: number): string;
}
export declare function dateLocale(options: DateLocaleOptions): DateLocale;
