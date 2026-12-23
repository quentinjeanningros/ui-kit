import { describe, expect, test } from "vitest";
import {
  addMonths,
  type Day,
  parseIsoDay,
  parseIsoTime,
  startOfWeek,
  toIsoDay,
  toIsoTime,
  weekdayOf,
} from "./days";

const day = (iso: string): Day => {
  const parsed = parseIsoDay(iso);
  if (parsed === undefined) throw new Error(`not a day: ${iso}`);
  return parsed;
};

describe("days", () => {
  test("reads and writes ISO days, and refuses those that do not exist", () => {
    expect(toIsoDay(day("2026-12-24"))).toBe("2026-12-24");
    expect(toIsoDay(day("1000-01-01"))).toBe("1000-01-01");
    for (const bad of ["2026-02-29", "2026-13-01", "2026-00-10", "24/12/2026", "", null]) {
      expect(parseIsoDay(bad)).toBeUndefined();
    }
  });

  test("a month added keeps the date, or takes the month's last day", () => {
    expect(toIsoDay(addMonths(day("2027-01-31"), 1))).toBe("2027-02-28");
    expect(toIsoDay(addMonths(day("2028-02-29"), 12))).toBe("2029-02-28");
    expect(toIsoDay(addMonths(day("2026-01-15"), -1))).toBe("2025-12-15");
  });

  test("weeks start on the asked weekday, before 1970 too", () => {
    expect(weekdayOf(day("2026-12-24"))).toBe(4);
    expect(weekdayOf(day("1969-12-28"))).toBe(0);
    expect(toIsoDay(startOfWeek(day("2026-12-24"), 1))).toBe("2026-12-21");
    expect(toIsoDay(startOfWeek(day("2026-12-24"), 0))).toBe("2026-12-20");
    expect(toIsoDay(startOfWeek(day("2026-12-24"), 6))).toBe("2026-12-19");
  });

  test("reads and writes ISO times", () => {
    expect(parseIsoTime("08:05")).toBe(485);
    expect(toIsoTime(485)).toBe("08:05");
    expect(parseIsoTime("24:00")).toBeUndefined();
    expect(parseIsoTime("8:00")).toBeUndefined();
  });
});
