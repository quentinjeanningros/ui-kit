import { type DateLocale } from "./dateLocale";
import { type Day } from "./days";
/**
 * Reads a typed date: "24 12", "24 Dec", "24/12/26", "2026-12-24", "24", "tomorrow", "mon", or the
 * field's own text edited. Numbers go in the locale's order. Without a year (or a month), it is
 * this year's (or month's), or the next one when that falls before `min`.
 */
export declare function parseTypedDate(text: string, locale: DateLocale, today: Day, min?: Day): Day | undefined;
/** Reads a typed time as minutes since midnight: "8", "8:30", "0830", "8h30", "8.30 pm", "오후 8:30". */
export declare function parseTypedTime(text: string, locale: DateLocale): number | undefined;
export interface TypedDateTime {
    day?: Day;
    minutes?: number;
}
/**
 * Reads a date, a time, or both: "24 Dec 8:30", "tomorrow 8pm", "Thu 24 Dec 2026 · 08:00". What is
 * not typed is left out; undefined when a part cannot be read.
 */
export declare function parseTypedDateTime(text: string, locale: DateLocale, today: Day, min?: Day): TypedDateTime | undefined;
