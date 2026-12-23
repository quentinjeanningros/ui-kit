import { type Day, dayToUtc, utcToDay } from "./days";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

const clocks = new Map<string, Intl.DateTimeFormat>();

function clockOf(zone: string): Intl.DateTimeFormat {
  let clock = clocks.get(zone);
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    clocks.set(zone, clock);
  }
  return clock;
}

export function systemZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** How far the zone's clocks are ahead of UTC at that instant, in ms. */
function offsetAt(instant: number, zone: string): number {
  const parts: Record<string, number> = {};
  for (const { type, value } of clockOf(zone).formatToParts(instant)) parts[type] = Number(value);
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts;
  const wall = Date.UTC(year, month - 1, day, hour, minute, second);
  return wall - Math.floor(instant / 1000) * 1000;
}

export interface WallTime {
  day: Day;
  /** Since midnight, as the clock shows them. */
  minutes: number;
}

/** What the zone's calendar and clock show at that instant. */
export function wallTimeOf(instant: number, zone: string): WallTime {
  const wall = instant + offsetAt(instant, zone);
  const day = utcToDay(wall);
  return { day, minutes: Math.floor((wall - dayToUtc(day)) / MINUTE_MS) };
}

export interface DayClock {
  /**
   * The instants at which the clock shows that time: one, none when the clocks skip it going
   * forward, or two, in order, when they go back over it.
   */
  instants(minutes: number): number[];
  /** Where a skipped time lands once the clocks have gone forward: 02:30 gives 03:30. */
  afterGap(minutes: number): number;
}

/** The clock of one day in one zone. The offsets on either side of the day tell if it changes. */
export function dayClock(day: Day, zone: string): DayClock {
  const midnight = dayToUtc(day);
  const before = offsetAt(midnight - DAY_MS, zone);
  const after = offsetAt(midnight + 2 * DAY_MS, zone);
  const at = (minutes: number, offset: number) => midnight + minutes * MINUTE_MS - offset;
  return {
    instants(minutes) {
      if (before === after) return [at(minutes, before)];
      return [before, after]
        .filter((offset) => offsetAt(at(minutes, offset), zone) === offset)
        .map((offset) => at(minutes, offset))
        .sort((a, b) => a - b);
    },
    afterGap: (minutes) => at(minutes, before),
  };
}

/** "GMT+2", to tell apart the two passes of an hour that comes twice. */
export function offsetName(instant: number, zone: string): string {
  const format = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" });
  return format.formatToParts(instant).find(({ type }) => type === "timeZoneName")?.value ?? "";
}
