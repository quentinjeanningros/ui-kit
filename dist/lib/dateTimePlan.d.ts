import type { Day } from "./days";
import { type WallTime } from "./zone";
export declare const DEFAULT_TIME: number;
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
export declare function dateTimePlan({ value, min, zone }: DateTimePlanOptions): DateTimePlan;
