/** A calendar day as a whole number of days since 1 January 1970: no hours, so no time zone. */
export type Day = number;

/** A month as a whole number of months since year 0. */
export type Month = number;

const DAY_MS = 86_400_000;

/** The calendar runs from year 1000 to 2999. */
export const FIRST_YEAR = 1000;
export const LAST_YEAR = 2999;

export function dayOf(year: number, month: number, date: number): Day {
  return Date.UTC(year, month - 1, date) / DAY_MS;
}

export const FIRST_DAY = dayOf(FIRST_YEAR, 1, 1);
export const LAST_DAY = dayOf(LAST_YEAR, 12, 31);

/** The day's midnight in UTC, for the Intl formats, which all run in UTC. */
export function dayToUtc(day: Day): number {
  return day * DAY_MS;
}

export function utcToDay(ms: number): Day {
  return Math.floor(ms / DAY_MS);
}

export function yearOf(day: Day): number {
  return new Date(dayToUtc(day)).getUTCFullYear();
}

export function dateOf(day: Day): number {
  return new Date(dayToUtc(day)).getUTCDate();
}

export function monthOf(day: Day): Month {
  return yearOf(day) * 12 + new Date(dayToUtc(day)).getUTCMonth();
}

export function startOfMonth(month: Month): Day {
  return dayOf(Math.floor(month / 12), (month % 12) + 1, 1);
}

/** Same date `count` months away, or the month's last day when it has no such date. */
export function addMonths(day: Day, count: number): Day {
  const start = startOfMonth(monthOf(day) + count);
  const last = startOfMonth(monthOf(day) + count + 1) - 1;
  return Math.min(start + dateOf(day) - 1, last);
}

/** 0 for Sunday to 6 for Saturday. */
export function weekdayOf(day: Day): number {
  return (((day + 4) % 7) + 7) % 7;
}

/** The day `weekStart` falls on in the week of `day`. */
export function startOfWeek(day: Day, weekStart: number): Day {
  return day - ((weekdayOf(day) - weekStart + 7) % 7);
}

/** The day, or undefined for one that does not exist or is out of the calendar's years. */
export function realDay(year: number, month: number, date: number): Day | undefined {
  if (year < FIRST_YEAR || year > LAST_YEAR) return undefined;
  if (month < 1 || month > 12 || date < 1) return undefined;
  const day = dayOf(year, month, date);
  return dateOf(day) === date ? day : undefined;
}

/** Reads "2026-12-24"; undefined for anything else. */
export function parseIsoDay(iso: string | null | undefined): Day | undefined {
  const match = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? realDay(Number(match[1]), Number(match[2]), Number(match[3])) : undefined;
}

export function toIsoDay(day: Day): string {
  return new Date(dayToUtc(day)).toISOString().slice(0, 10);
}

/** Reads "08:30" as minutes since midnight; undefined for anything else. */
export function parseIsoTime(iso: string | null | undefined): number | undefined {
  const match = iso?.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
}

export function toIsoTime(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}
