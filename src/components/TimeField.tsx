import { Clock } from "lucide-react";
import { type DateLocaleOptions, dateLocale } from "../lib/dateLocale";
import { parseIsoTime, toIsoTime } from "../lib/days";
import { parseTypedTime } from "../lib/typedDate";
import { PickerField } from "./PickerField";
import { TimeColumns } from "./TimeColumns";

export interface TimeFieldProps extends Omit<DateLocaleOptions, "weekStart"> {
  /** Accessible name, e.g. "Send at". */
  label: string;
  /** "08:00", on a 24-hour clock whatever the field shows, or null when empty. */
  value: string | null;
  /** The first time that can be picked, "14:20": the current time when the day is today. */
  min?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Message below the field, which turns red. */
  error?: string;
  /** Shown when the value, or a typed time, is before `min`. */
  minMessage?: string;
  onChange: (value: string | null) => void;
}

const DEFAULT_TIME = 8 * 60;

/**
 * A time of day, picked in columns that go round, in steps of 5 minutes, or typed to the minute:
 * "8:37", "0837", "8pm". It knows no day: for one whose clocks may change, use DateTimeField.
 */
export function TimeField({
  label,
  value,
  min,
  placeholder = "Pick a time",
  disabled = false,
  error,
  minMessage = "That time has passed today.",
  onChange,
  ...localeOptions
}: TimeFieldProps) {
  const locale = dateLocale(localeOptions);
  const time = parseIsoTime(value);
  const first = parseIsoTime(min) ?? 0;
  const refuse = (picked: number) => (picked < first ? minMessage : undefined);

  return (
    <PickerField
      label={label}
      icon={<Clock size={16} aria-hidden />}
      text={time === undefined ? "" : locale.time(time)}
      placeholder={placeholder}
      mono
      disabled={disabled}
      error={error ?? (time === undefined ? undefined : refuse(time))}
      panelLabel={`${label}: time`}
      read={(typed) => parseTypedTime(typed, locale)}
      unreadable="Type a time, like 8:30."
      refuse={refuse}
      onCommit={(picked) => onChange(picked === null ? null : toIsoTime(picked))}
    >
      {(typed, take) => (
        <div className="uk-time-panel" data-twelve={locale.hours === 12 || undefined}>
          <TimeColumns
            value={typed ?? time ?? Math.max(DEFAULT_TIME, first)}
            isOff={(minutes) => minutes < first}
            locale={locale}
            onPick={take}
          />
        </div>
      )}
    </PickerField>
  );
}
