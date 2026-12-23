import { describe, expect, test } from "vitest";
import { dateLocale } from "./dateLocale";
import { parseIsoDay, toIsoDay } from "./days";
import { parseTypedDate, parseTypedDateTime, parseTypedTime } from "./typedDate";

const british = dateLocale({ locale: "en-GB" });
const american = dateLocale({ locale: "en-US" });
const french = dateLocale({ locale: "fr-FR" });
const today = parseIsoDay("2026-12-23") ?? 0;

const read = (text: string, locale = british, min?: number) => {
  const day = parseTypedDate(text, locale, today, min);
  return day === undefined ? undefined : toIsoDay(day);
};

describe("the locale", () => {
  test("gives the first weekday, the clock and the texts, and lets them be set", () => {
    expect([british.weekStart, american.weekStart]).toEqual([1, 0]);
    expect([british.hours, american.hours]).toEqual([24, 12]);
    expect([british.time(485), american.time(485)]).toEqual(["08:05", "8:05 AM"]);
    expect(british.day(today)).toBe("Wed 23 Dec 2026");
    expect(french.monthYear(today)).toBe("Décembre 2026");
    expect(french.today).toBe("Aujourd’hui");
    const own = dateLocale({ locale: "en-US", weekStart: 1, hours: 24 });
    expect([own.weekStart, own.time(485)]).toEqual([1, "08:05"]);
  });

  test("its own texts read back, in many languages", () => {
    for (const locale of ["en-GB", "en-US", "fr", "de", "es", "pt-BR", "ru", "ja", "ko", "ar"]) {
      const names = dateLocale({ locale });
      const text = `${names.day(today)} · ${names.time(1205)}`;
      expect([locale, parseTypedDateTime(text, names, today)]).toEqual([
        locale,
        { day: today, minutes: 1205 },
      ]);
    }
  });
});

describe("a typed date", () => {
  test.each([
    ["24 12", "2026-12-24"],
    ["24/12/26", "2026-12-24"],
    ["24 Dec", "2026-12-24"],
    ["dec 24", "2026-12-24"],
    ["2026-12-24", "2026-12-24"],
    ["24", "2026-12-24"],
    ["5.5.85", "1985-05-05"],
    ["today", "2026-12-23"],
    ["tomorrow", "2026-12-24"],
    ["mon", "2026-12-28"],
    ["wed", "2026-12-30"],
  ])("%s", (text, iso) => {
    expect(read(text)).toBe(iso);
  });

  test("numbers go in the locale's order, words in its language or English", () => {
    expect(read("12 24", american)).toBe("2026-12-24");
    expect(read("demain", french)).toBe("2026-12-24");
    expect(read("3 aout", french)).toBe("2026-08-03");
    expect(read("24 Dec", french)).toBe("2026-12-24");
    expect(read("mar", french)).toBe("2026-12-29");
    expect(read("3 mar", french)).toBe("2026-03-03");
  });

  test("without a year it is the next one from the minimum on", () => {
    expect(read("3 1")).toBe("2026-01-03");
    expect(read("3 1", british, today)).toBe("2027-01-03");
    expect(read("5", british, today)).toBe("2027-01-05");
    expect(read("21 dec 2026", british, today)).toBe("2026-12-21");
  });

  test.each(["31 2", "32", "zzz", "", "1 2 3 4", "24 13"])("%j is no date", (text) => {
    expect(read(text)).toBeUndefined();
  });
});

describe("a typed time", () => {
  test.each([
    ["8", 480],
    ["8:37", 517],
    ["0837", 517],
    ["837", 517],
    ["8h30", 510],
    ["8.30 pm", 1230],
    ["8 p.m.", 1200],
    ["12am", 0],
    ["23:59", 1439],
  ])("%s", (text, minutes) => {
    expect(parseTypedTime(text, british)).toBe(minutes);
  });

  test.each(["24:00", "8:60", "8:3", "13pm", "noon", ""])("%j is no time", (text) => {
    expect(parseTypedTime(text, british)).toBeUndefined();
  });
});

describe("a typed date and time", () => {
  const day = parseIsoDay("2026-12-24");
  test.each([
    ["24 Dec 8:30", { day, minutes: 510 }],
    ["tomorrow 8pm", { day, minutes: 1200 }],
    ["09:30", { day: undefined, minutes: 570 }],
    ["24 12", { day, minutes: undefined }],
    ["zzz 8:30", undefined],
    ["24 Dec 25:00", undefined],
  ])("%s", (text, expected) => {
    expect(parseTypedDateTime(text, british, today)).toEqual(expected);
  });
});
