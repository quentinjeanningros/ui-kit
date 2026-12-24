import type { Day } from "./days";
import { dayClock, type WallTime, wallTimeOf } from "./zone";

export const DEFAULT_TIME = 8 * 60;
const MINUTE_MS = 60_000;
const STEP_MS = 5 * MINUTE_MS;

export interface DateTimePlanOptions {
  value: Date | null;
  /** The first instant that can be picked. */
  min: Date | undefined;
  zone: string;
}

/** What a date and time control knows of its value, in its zone and from its minimum on. */
export interface DateTimePlan {
  zone: string;
  today: Day;
  /** The first instant that can be picked, -Infinity without a minimum. */
  start: number;
  firstDay: Day | undefined;
  /** The value to the minute, and what the clock shows then; undefined when empty. */
  instant: number | undefined;
  wall: WallTime | undefined;
  /** What to show: the value, or the time offered while there is none. */
  shown: WallTime;
  instantOf(wall: WallTime): number;
  /** The part of the value that is before the minimum, if any. */
  expired: "day" | "time" | undefined;
  /** The same for a time to pick. */
  passed(wall: WallTime): "day" | "time" | undefined;
  /**
   * A picked day may leave the time in the past: it then moves to the first one to come, in steps
   * of 5 minutes, or to the minute when the next step is on another day.
   */
  upcoming(picked: WallTime): WallTime;
}

export function dateTimePlan({ value, min, zone }: DateTimePlanOptions): DateTimePlan {
  const instant = value ? Math.floor(value.getTime() / MINUTE_MS) * MINUTE_MS : undefined;
  const wall = instant === undefined ? undefined : wallTimeOf(instant, zone);
  const today = wallTimeOf(Date.now(), zone).day;
  const start = min?.getTime() ?? Number.NEGATIVE_INFINITY;
  const firstDay = min && wallTimeOf(start, zone).day;

  /** The pass of a repeated hour the value is in, kept while the time changes. */
  const pass =
    wall && instant !== undefined
      ? dayClock(wall.day, zone).instants(wall.minutes).indexOf(instant)
      : 0;

  const instantOf = ({ day, minutes }: WallTime): number => {
    const clock = dayClock(day, zone);
    const passes = clock.instants(minutes);
    const same = passes[pass];
    if (same !== undefined && same >= start) return same;
    return passes.find((at) => at >= start) ?? passes[0] ?? clock.afterGap(minutes);
  };

  const early = ({ day }: WallTime) => (firstDay !== undefined && day < firstDay ? "day" : "time");
  const passed = (at: WallTime) => (instantOf(at) < start ? early(at) : undefined);

  const firstBy = (step: number) => wallTimeOf(Math.ceil(start / step) * step, zone);
  const upcoming = (picked: WallTime) => {
    if (!passed(picked)) return picked;
    const next = firstBy(STEP_MS);
    return next.day === firstDay ? next : firstBy(MINUTE_MS);
  };

  return {
    zone,
    today,
    start,
    firstDay,
    instant,
    wall,
    shown: wall ?? upcoming({ day: today, minutes: DEFAULT_TIME }),
    instantOf,
    expired: wall && value && value.getTime() < start ? early(wall) : undefined,
    passed,
    upcoming,
  };
}
