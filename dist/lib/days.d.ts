/** A calendar day as a whole number of days since 1 January 1970: no hours, so no time zone. */
export type Day = number;
/** A month as a whole number of months since year 0. */
export type Month = number;
/** The calendar runs from year 1000 to 2999. */
export declare const FIRST_YEAR = 1000;
export declare const LAST_YEAR = 2999;
export declare function dayOf(year: number, month: number, date: number): Day;
export declare const FIRST_DAY: number;
export declare const LAST_DAY: number;
/** The day's midnight in UTC, for the Intl formats, which all run in UTC. */
export declare function dayToUtc(day: Day): number;
export declare function utcToDay(ms: number): Day;
export declare function yearOf(day: Day): number;
export declare function dateOf(day: Day): number;
export declare function monthOf(day: Day): Month;
export declare function startOfMonth(month: Month): Day;
/** Same date `count` months away, or the month's last day when it has no such date. */
export declare function addMonths(day: Day, count: number): Day;
/** 0 for Sunday to 6 for Saturday. */
export declare function weekdayOf(day: Day): number;
/** The day `weekStart` falls on in the week of `day`. */
export declare function startOfWeek(day: Day, weekStart: number): Day;
/** The day, or undefined for one that does not exist or is out of the calendar's years. */
export declare function realDay(year: number, month: number, date: number): Day | undefined;
/** Reads "2026-12-24"; undefined for anything else. */
export declare function parseIsoDay(iso: string | null | undefined): Day | undefined;
export declare function toIsoDay(day: Day): string;
/** Reads "08:30" as minutes since midnight; undefined for anything else. */
export declare function parseIsoTime(iso: string | null | undefined): number | undefined;
export declare function toIsoTime(minutes: number): string;
