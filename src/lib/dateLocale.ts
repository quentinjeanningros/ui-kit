import { type Day, dayToUtc, startOfMonth } from "./days";

const UTC = { timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" } as const;
const MONDAY = 1;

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

function capital(text: string, tag: string): string {
  return text.charAt(0).toLocaleUpperCase(tag) + text.slice(1);
}

function weekStartOf(tag: string): number {
  const locale = new Intl.Locale(tag) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const info = locale.getWeekInfo?.() ?? locale.weekInfo;
  return (info?.firstDay ?? MONDAY) % 7;
}

function create(asked: string | undefined): (options: DateLocaleOptions) => DateLocale {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(asked, { ...options, ...UTC });
  const { locale: tag, hourCycle } = format({ hour: "numeric" }).resolvedOptions();
  const names = (options: Intl.DateTimeFormatOptions, days: Day[]) => {
    const { format: write } = format(options);
    return days.map((day) => write(dayToUtc(day)));
  };
  const monthStarts = Array.from({ length: 12 }, (_, month) => startOfMonth(2026 * 12 + month));
  const sundayOn = Array.from({ length: 7 }, (_, index) => index + 3);
  const ymd = { year: "numeric", month: "long", day: "numeric" } as const;
  const short = format({ ...ymd, month: "short", weekday: "short" });
  const long = format({ ...ymd, weekday: "long" });
  const monthYear = format({ year: "numeric", month: "long" });
  const order = format({ ...ymd, month: "numeric" })
    .formatToParts(0)
    .map(({ type }) => type);
  const relative = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
  const ampm = format({ hour: "numeric", hour12: true });
  const half = (hour: number) =>
    ampm.formatToParts(hour * 3_600_000).find(({ type }) => type === "dayPeriod")?.value ?? "";
  const clocks = {
    12: format({ hour: "numeric", minute: "2-digit", hourCycle: "h12" }),
    24: format({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };

  const shared = {
    dayFirst: order.indexOf("day") < order.indexOf("month"),
    months: names({ month: "long" }, monthStarts),
    shortMonths: names({ month: "short" }, monthStarts),
    weekdays: names({ weekday: "long" }, sundayOn),
    shortWeekdays: names({ weekday: "short" }, sundayOn),
    near: [relative.format(-1, "day"), relative.format(0, "day"), relative.format(1, "day")],
    today: capital(relative.format(0, "day"), tag),
    halves: [half(0), half(12)],
    day: (day: Day) => short.format(dayToUtc(day)).replaceAll(",", ""),
    longDay: (day: Day) => long.format(dayToUtc(day)),
    monthYear: (day: Day) => capital(monthYear.format(dayToUtc(day)), tag),
  } as const;
  const localWeekStart = weekStartOf(tag);
  const localHours = hourCycle === "h11" || hourCycle === "h12" ? 12 : 24;

  return ({ weekStart = localWeekStart, hours = localHours }) => ({
    ...shared,
    weekStart,
    hours,
    time: (minutes) => clocks[hours].format(minutes * 60_000).replace(/\s/g, " "),
  });
}

const known = new Map<string | undefined, ReturnType<typeof create>>();

export function dateLocale(options: DateLocaleOptions): DateLocale {
  let make = known.get(options.locale);
  if (!make) {
    make = create(options.locale);
    known.set(options.locale, make);
  }
  return make(options);
}
