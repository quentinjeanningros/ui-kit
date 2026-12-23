import { type DateLocale, dateLocale } from "./dateLocale";
import { type Day, monthOf, realDay, weekdayOf, yearOf } from "./days";

const english = dateLocale({ locale: "en" });

function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Index of the name `word` is the start of, in the locale's language then in English. */
function find(word: string, ...lists: (readonly string[])[]): number | undefined {
  for (const names of lists) {
    const index = names.findIndex((name) => plain(name).startsWith(word));
    if (index >= 0) return index;
  }
  return undefined;
}

function fullYear(typed: number, today: Day): number {
  if (typed >= 100) return typed;
  return typed > (yearOf(today) % 100) + 20 ? 1900 + typed : 2000 + typed;
}

/** The day named by a word alone: "tomorrow", "mon" (the next one). */
function namedDay(word: string, locale: DateLocale, today: Day): Day | undefined {
  const near = find(word, locale.near, english.near);
  if (word.length >= 3 && near !== undefined) return today + near - 1;
  const { weekdays, shortWeekdays } = locale;
  const weekday = find(word, weekdays, shortWeekdays, english.weekdays);
  if (word.length < 2 || weekday === undefined) return undefined;
  return today + ((weekday - weekdayOf(today) + 6) % 7) + 1;
}

/**
 * Reads a typed date: "24 12", "24 Dec", "24/12/26", "2026-12-24", "24", "tomorrow", "mon", or the
 * field's own text edited. Numbers go in the locale's order. Without a year (or a month), it is
 * this year's (or month's), or the next one when that falls before `min`.
 */
export function parseTypedDate(
  text: string,
  locale: DateLocale,
  today: Day,
  min?: Day,
): Day | undefined {
  const typed = plain(text).trim();
  const numbers = (typed.match(/\d+/g) ?? []).map(Number);
  const words = (typed.match(/\p{L}+/gu) ?? []).filter((word) => word.length >= 3);
  if (numbers.length === 0) return typed ? namedDay(typed, locale, today) : undefined;
  if (numbers.length > 3) return undefined;

  const months = words
    .map((word) => find(word, locale.months, locale.shortMonths, english.months))
    .filter((month) => month !== undefined);
  const named = months.at(-1);
  const yearFirst = (numbers[0] ?? 0) >= 1000;
  if (yearFirst) numbers.push(numbers.shift() ?? 0);

  if (named !== undefined) {
    const [date = 0, year] = numbers;
    return numbers.length > 2 ? undefined : nearest(date, named + 1, year);
  }
  const [first = 0, second, year] = numbers;
  if (second === undefined) {
    const month = monthOf(today);
    const inMonth = (index: number) => realDay(Math.floor(index / 12), (index % 12) + 1, first);
    const day = inMonth(month);
    return min !== undefined && (day === undefined || day < min) ? inMonth(month + 1) : day;
  }
  return locale.dayFirst && !yearFirst
    ? nearest(first, second, year)
    : nearest(second, first, year);

  function nearest(date: number, month: number, year?: number): Day | undefined {
    if (year !== undefined) return realDay(fullYear(year, today), month, date);
    const day = realDay(yearOf(today), month, date);
    const passed = min !== undefined && (day === undefined || day < min);
    return passed ? realDay(yearOf(today) + 1, month, date) : day;
  }
}

/** Reads a typed time as minutes since midnight: "8", "8:30", "0830", "8h30", "8.30 pm", "오후 8:30". */
export function parseTypedTime(text: string, locale: DateLocale): number | undefined {
  const typed = plain(text)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(\D+)(\d.*)$/, "$2 $1")
    .trim();
  const match = typed.match(/^(\d{1,2})(?: ?[:.h] ?(\d{2})|(\d{2})| ?h)? ?(\D*)$/);
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? match[3] ?? 0);
  const word = (match[4] ?? "").replaceAll(".", "");
  const half = word ? find(word, locale.halves, english.halves) : undefined;
  if (word && half === undefined) return undefined;
  if (minute > 59 || hour > 23 || (word && (hour < 1 || hour > 12))) return undefined;
  return (half === undefined ? hour : (hour % 12) + half * 12) * 60 + minute;
}

export interface TypedDateTime {
  day?: Day;
  minutes?: number;
}

/**
 * Reads a date, a time, or both: "24 Dec 8:30", "tomorrow 8pm", "Thu 24 Dec 2026 · 08:00". What is
 * not typed is left out; undefined when a part cannot be read.
 */
export function parseTypedDateTime(
  text: string,
  locale: DateLocale,
  today: Day,
  min?: Day,
): TypedDateTime | undefined {
  const typed = text.replace(/\(.*?\)/g, "").trim();
  const clock = /(?:^|\s)\d{1,2}(?:\s?[:h]\s?\d{2}|\s?h|\s?[ap]\.?m\.?)(?:\s?\D{1,6})?$/i;
  const at = typed.includes("·") ? typed.indexOf("·") : typed.search(clock);
  const datePart = (at < 0 ? typed : typed.slice(0, at)).trim();
  const timePart = at < 0 ? "" : typed.slice(at).replace("·", "").trim();
  const day = datePart ? parseTypedDate(datePart, locale, today, min) : undefined;
  const minutes = timePart ? parseTypedTime(timePart, locale) : undefined;
  if ((datePart && day === undefined) || (timePart && minutes === undefined)) return undefined;
  return day === undefined && minutes === undefined ? undefined : { day, minutes };
}
