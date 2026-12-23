import { Calendar as CalendarIcon } from "lucide-react";
import { type DateLocaleOptions, dateLocale } from "../lib/dateLocale";
import type { Day } from "../lib/days";
import { parseTypedDateTime } from "../lib/typedDate";
import { dayClock, offsetName, systemZone, type WallTime, wallTimeOf } from "../lib/zone";
import { Calendar } from "./Calendar";
import { PickerField } from "./PickerField";
import { SegmentedControl } from "./SegmentedControl";
import { TimeColumns } from "./TimeColumns";

export interface DateTimeFieldProps extends DateLocaleOptions {
  /** Accessible name, e.g. "Send later". */
  label: string;
  /** An instant, so that an hour the clocks go through twice is never in doubt. Null when empty. */
  value: Date | null;
  /** The first instant that can be picked: now, for a plan. Without it, any can. */
  min?: Date;
  /** IANA name, e.g. "Europe/Paris". Default: the system's. */
  timeZone?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Message below the field, which turns red. */
  error?: string;
  /** Shown when the value, or a typed day, is before the day of `min`. */
  minMessage?: string;
  /** Shown when the value, or a typed time, is before `min` on its day. */
  minTimeMessage?: string;
  onChange: (value: Date | null) => void;
}

const DEFAULT_TIME = 8 * 60;
const MINUTE_MS = 60_000;
const STEP_MS = 5 * MINUTE_MS;

/**
 * A day and a time in one field and one popover: weeks on the left, time on the right. Typed as
 * "24 Dec 8:30", "tomorrow 8pm" or a part of it. Where the clocks change, the hour they skip is
 * off, and the hour they repeat asks which of the two.
 */
export function DateTimeField({
  label,
  value,
  min,
  timeZone: zone = systemZone(),
  placeholder = "Pick a date and time",
  disabled = false,
  error,
  minMessage = "That day has passed.",
  minTimeMessage = "That time has passed today.",
  onChange,
  ...localeOptions
}: DateTimeFieldProps) {
  const locale = dateLocale(localeOptions);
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

  const tooEarly = ({ day }: WallTime) =>
    firstDay !== undefined && day < firstDay ? minMessage : minTimeMessage;
  const refuse = (typed: WallTime) => (instantOf(typed) < start ? tooEarly(typed) : undefined);

  /** A picked day may leave the time in the past: it then moves to the first one to come. */
  const upcoming = (picked: WallTime): WallTime =>
    refuse(picked) ? wallTimeOf(Math.ceil(start / STEP_MS) * STEP_MS, zone) : picked;

  const textOf = ({ day, minutes }: WallTime) => `${locale.day(day)} · ${locale.time(minutes)}`;

  return (
    <PickerField<WallTime>
      label={label}
      icon={<CalendarIcon size={16} aria-hidden />}
      text={wall ? textOf(wall) : ""}
      placeholder={placeholder}
      disabled={disabled}
      error={error ?? (wall && value && value.getTime() < start ? tooEarly(wall) : undefined)}
      panelLabel={`${label}: calendar and time`}
      read={(typed) => {
        const parts = parseTypedDateTime(typed, locale, today, firstDay);
        const { day = wall?.day ?? today, minutes = wall?.minutes ?? DEFAULT_TIME } = parts ?? {};
        return parts && { day, minutes };
      }}
      unreadable="Type a date and time, like 24 Dec 8:30."
      refuse={refuse}
      onCommit={(picked) => onChange(picked && new Date(instantOf(picked)))}
    >
      {(typed, take) => {
        const at = typed ?? wall;
        const { day, minutes } = at ?? upcoming({ day: today, minutes: DEFAULT_TIME });
        const clock = dayClock(day, zone);
        const passes = clock.instants(minutes);
        const pickDay = (picked: Day) => take(upcoming({ day: picked, minutes }));
        return (
          <>
            <div className="uk-date-time">
              <Calendar
                value={at?.day}
                shown={day}
                today={today}
                min={firstDay}
                locale={locale}
                onPick={pickDay}
                onToday={() => pickDay(today)}
              />
              <TimeColumns
                value={minutes}
                isOff={(of) => !clock.instants(of).some((candidate) => candidate >= start)}
                locale={locale}
                onPick={(picked) => take({ day, minutes: picked })}
              />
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
                  value={instant ?? 0}
                  options={passes.map((candidate, index) => ({
                    value: candidate,
                    label: `${index === 0 ? "First" : "Second"}, ${offsetName(candidate, zone)}`,
                    disabled: candidate < start,
                  }))}
                  onChange={(picked) => onChange(new Date(picked))}
                />
              </div>
            )}
          </>
        );
      }}
    </PickerField>
  );
}
