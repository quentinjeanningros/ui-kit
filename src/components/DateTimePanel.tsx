import type { DateLocale } from "../lib/dateLocale";
import type { DateTimePlan } from "../lib/dateTimePlan";
import type { Day } from "../lib/days";
import { dayClock, offsetName, type WallTime, wallTimeOf } from "../lib/zone";
import { Calendar } from "./Calendar";
import { SegmentedControl } from "./SegmentedControl";
import { TimeColumns } from "./TimeColumns";

export interface DateTimePanelProps {
  plan: DateTimePlan;
  /** What the text being typed means so far, shown in place of the value. */
  typed: WallTime | undefined;
  locale: DateLocale;
  onPick: (picked: WallTime) => void;
  /** One of the two passes of a repeated hour. */
  onPickPass: (instant: number) => void;
}

/**
 * Weeks and time side by side, or one above the other when they do not fit. Where the clocks
 * change, the hour they skip is off, and the hour they repeat asks which of the two.
 */
export function DateTimePanel({ plan, typed, locale, onPick, onPickPass }: DateTimePanelProps) {
  const { zone, start, today, upcoming } = plan;
  const { day, minutes } = typed ?? plan.shown;
  const clock = dayClock(day, zone);
  const passes = clock.instants(minutes);
  const pickDay = (picked: Day) => onPick(upcoming({ day: picked, minutes }));

  return (
    <>
      <div className="uk-date-time">
        <Calendar
          value={(typed ?? plan.wall)?.day}
          shown={day}
          today={today}
          min={plan.firstDay}
          locale={locale}
          onPick={pickDay}
          onToday={() => pickDay(today)}
        />
        <div className="uk-date-time__time">
          <TimeColumns
            value={minutes}
            isOff={(of) => !clock.instants(of).some((candidate) => candidate >= start)}
            locale={locale}
            onPick={(picked) => onPick({ day, minutes: picked })}
          />
        </div>
      </div>
      {passes.length === 0 && (
        <p className="uk-date-time__note" role="status">
          The clocks skip {locale.time(minutes)} that day: it becomes{" "}
          {locale.time(wallTimeOf(clock.afterGap(minutes), zone).minutes)}.
        </p>
      )}
      {!typed && passes.length > 1 && (
        <div className="uk-date-time__note" role="status">
          {locale.time(minutes)} comes twice that day.
          <SegmentedControl
            ariaLabel="Which one"
            value={plan.instant ?? 0}
            options={passes.map((candidate, index) => ({
              value: candidate,
              label: `${index === 0 ? "First" : "Second"}, ${offsetName(candidate, zone)}`,
              disabled: candidate < start,
            }))}
            onChange={onPickPass}
          />
        </div>
      )}
    </>
  );
}
