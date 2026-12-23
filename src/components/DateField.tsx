import { Calendar as CalendarIcon } from "lucide-react";
import { type DateLocaleOptions, dateLocale } from "../lib/dateLocale";
import { parseIsoDay, toIsoDay } from "../lib/days";
import { parseTypedDate } from "../lib/typedDate";
import { systemZone, wallTimeOf } from "../lib/zone";
import { Calendar } from "./Calendar";
import { PickerField } from "./PickerField";

export interface DateFieldProps extends DateLocaleOptions {
  /** Accessible name, e.g. "Send on". */
  label: string;
  /** "2026-12-24", or null when empty. */
  value: string | null;
  /** The first day that can be picked, "2026-12-23". Without it, any day can. */
  min?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Message below the field, which turns red. */
  error?: string;
  /** Shown when the value, or a typed day, is before `min`. */
  minMessage?: string;
  onChange: (value: string | null) => void;
}

/**
 * A day, picked in a calendar whose weeks scroll without end or typed: "24 12", "24 Dec",
 * "tomorrow", "mon". Enter confirms, Escape closes; emptying the text gives null.
 */
export function DateField({
  label,
  value,
  min,
  placeholder = "Pick a date",
  disabled = false,
  error,
  minMessage = "That day has passed.",
  onChange,
  ...localeOptions
}: DateFieldProps) {
  const locale = dateLocale(localeOptions);
  const today = wallTimeOf(Date.now(), systemZone()).day;
  const day = parseIsoDay(value);
  const first = parseIsoDay(min);
  const refuse = (picked: number) =>
    first !== undefined && picked < first ? minMessage : undefined;

  return (
    <PickerField
      label={label}
      icon={<CalendarIcon size={16} aria-hidden />}
      text={day === undefined ? "" : locale.day(day)}
      placeholder={placeholder}
      disabled={disabled}
      error={error ?? (day === undefined ? undefined : refuse(day))}
      panelLabel={`${label}: calendar`}
      read={(typed) => parseTypedDate(typed, locale, today, first)}
      unreadable="Type a date, like 24 Dec."
      refuse={refuse}
      onCommit={(picked) => onChange(picked === null ? null : toIsoDay(picked))}
    >
      {(typed, take, close) => (
        <Calendar
          value={typed ?? day}
          shown={typed ?? day ?? today}
          today={today}
          min={first}
          locale={locale}
          onPick={(picked) => {
            take(picked);
            close();
          }}
          onToday={() => take(today)}
        />
      )}
    </PickerField>
  );
}
