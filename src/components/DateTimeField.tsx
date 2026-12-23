import { Calendar as CalendarIcon } from "lucide-react";
import { type DateLocaleOptions, dateLocale } from "../lib/dateLocale";
import { DEFAULT_TIME, dateTimePlan } from "../lib/dateTimePlan";
import { parseTypedDateTime } from "../lib/typedDate";
import { systemZone, type WallTime } from "../lib/zone";
import { DateTimePanel } from "./DateTimePanel";
import { PickerField } from "./PickerField";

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
  const plan = dateTimePlan({ value, min, zone });
  const { wall, today, expired } = plan;
  const messages = { day: minMessage, time: minTimeMessage };
  const refuse = (at: WallTime) => {
    const passed = plan.passed(at);
    return passed && messages[passed];
  };

  const textOf = ({ day, minutes }: WallTime) => `${locale.day(day)} · ${locale.time(minutes)}`;

  return (
    <PickerField<WallTime>
      label={label}
      icon={<CalendarIcon size={16} aria-hidden />}
      text={wall ? textOf(wall) : ""}
      placeholder={placeholder}
      disabled={disabled}
      error={error ?? (expired && messages[expired])}
      panelLabel={`${label}: calendar and time`}
      read={(typed) => {
        const parts = parseTypedDateTime(typed, locale, today, plan.firstDay);
        const { day = wall?.day ?? today, minutes = wall?.minutes ?? DEFAULT_TIME } = parts ?? {};
        return parts && { day, minutes };
      }}
      unreadable="Type a date and time, like 24 Dec 8:30."
      refuse={refuse}
      onCommit={(picked) => onChange(picked && new Date(plan.instantOf(picked)))}
    >
      {(typed, take) => (
        <DateTimePanel
          plan={plan}
          typed={typed}
          locale={locale}
          onPick={take}
          onPickPass={(picked) => onChange(new Date(picked))}
        />
      )}
    </PickerField>
  );
}
