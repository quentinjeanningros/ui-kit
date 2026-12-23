import { describe, expect, test } from "vitest";
import { parseIsoDay } from "./days";
import { dayClock, offsetName, wallTimeOf } from "./zone";

const PARIS = "Europe/Paris";
const day = (iso: string) => parseIsoDay(iso) ?? Number.NaN;
const at = (iso: string, zone: string, minutes: number) =>
  dayClock(day(iso), zone)
    .instants(minutes)
    .map((instant) => new Date(instant).toISOString());

describe("time zones", () => {
  test("an ordinary time is one instant, on any day near a change too", () => {
    expect(at("2026-12-24", PARIS, 480)).toEqual(["2026-12-24T07:00:00.000Z"]);
    expect(at("2027-03-27", PARIS, 150)).toEqual(["2027-03-27T01:30:00.000Z"]);
    expect(at("2027-03-28", PARIS, 60)).toEqual(["2027-03-28T00:00:00.000Z"]);
    expect(at("2027-03-28", PARIS, 180)).toEqual(["2027-03-28T01:00:00.000Z"]);
    expect(at("2027-11-01", PARIS, 150)).toEqual(["2027-11-01T01:30:00.000Z"]);
  });

  test("clocks going forward skip a time, which lands an hour later", () => {
    const clock = dayClock(day("2027-03-28"), PARIS);
    expect(clock.instants(120)).toEqual([]);
    expect(clock.instants(179)).toEqual([]);
    expect(wallTimeOf(clock.afterGap(150), PARIS)).toEqual({
      day: day("2027-03-28"),
      minutes: 210,
    });
  });

  test("clocks going back pass a time twice, in order", () => {
    const twice = at("2027-10-31", PARIS, 150);
    expect(twice).toEqual(["2027-10-31T00:30:00.000Z", "2027-10-31T01:30:00.000Z"]);
    expect(twice.map((iso) => offsetName(Date.parse(iso), PARIS))).toEqual(["GMT+2", "GMT+1"]);
    expect(at("2027-10-31", PARIS, 180)).toHaveLength(1);
  });

  test("zones that change at midnight, by half an hour, or west of Greenwich", () => {
    expect(at("2026-09-06", "America/Santiago", 30)).toEqual([]);
    expect(at("2027-04-04", "Australia/Lord_Howe", 105)).toHaveLength(2);
    expect(at("2027-11-07", "America/New_York", 90)).toHaveLength(2);
  });

  test("a wall time has the zone's own day", () => {
    const instant = Date.parse("2026-12-24T23:30:00Z");
    expect(wallTimeOf(instant, PARIS)).toEqual({ day: day("2026-12-25"), minutes: 30 });
    expect(wallTimeOf(instant, "UTC")).toEqual({ day: day("2026-12-24"), minutes: 1410 });
  });
});
