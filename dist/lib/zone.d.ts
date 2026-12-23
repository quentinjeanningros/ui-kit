import { type Day } from "./days";
export declare function systemZone(): string;
export interface WallTime {
    day: Day;
    /** Since midnight, as the clock shows them. */
    minutes: number;
}
/** What the zone's calendar and clock show at that instant. */
export declare function wallTimeOf(instant: number, zone: string): WallTime;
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
export declare function dayClock(day: Day, zone: string): DayClock;
/** "GMT+2", to tell apart the two passes of an hour that comes twice. */
export declare function offsetName(instant: number, zone: string): string;
