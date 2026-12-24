import type { DateLocale } from "../lib/dateLocale";
import { TimeColumn } from "./TimeColumn";

export interface TimeColumnsProps {
  /** Minutes since midnight. */
  value: number;
  /** Times that cannot be picked: gone, or skipped by the clocks. */
  isOff: (minutes: number) => boolean;
  locale: DateLocale;
  onPick: (minutes: number) => void;
}

const MINUTE_STEP = 5;
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, index) => index * MINUTE_STEP);
/** Offered to the minute, when an hour has none of the steps left: from 23:57 on, 57. */
const LAST_MINUTES = [56, 57, 58, 59];
const HOURS = Array.from({ length: 12 }, (_, index) => index);

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Rows go round `minutes`, from the one next to a typed minute. */
function minuteAt(minutes: number[], minute: number, offset: number): number {
  if (offset === 0) return minute;
  const later = minutes.findIndex((candidate) => candidate >= minute);
  const next = later === -1 ? minutes.length : later;
  const from = offset > 0 && minutes[next] !== minute ? next - 1 : next;
  return minutes[wrap(from + offset, minutes.length)] ?? minute;
}

/** Hours, minutes and, on a 12-hour clock, AM or PM, with the chosen row in a band. */
export function TimeColumns({ value, isOff, locale, onPick }: TimeColumnsProps) {
  const hour = Math.floor(value / 60);
  const minute = value % 60;
  const half = Math.floor(hour / 12);
  const twelve = locale.hours === 12;

  const minuteIn = (of: number) =>
    [minute, ...MINUTES, ...LAST_MINUTES].find((candidate) => !isOff(of * 60 + candidate));
  const hourIn = (of: number) =>
    [hour % 12, ...HOURS]
      .map((candidate) => candidate + of * 12)
      .find((candidate) => minuteIn(candidate) !== undefined);

  const pickHour = (picked: number | undefined) => {
    const at = picked === undefined ? undefined : minuteIn(picked);
    if (picked !== undefined && at !== undefined) onPick(picked * 60 + at);
  };

  const free = [...MINUTES, ...LAST_MINUTES].find((candidate) => !isOff(hour * 60 + candidate));
  const minutes = free === undefined || MINUTES.includes(free) ? MINUTES : [...MINUTES, free];

  const pad = (of: number) => String(of).padStart(2, "0");

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a frame of its own
    <div className="uk-time" role="group" aria-label="Time" data-twelve={twelve || undefined}>
      <div className="uk-time__band" />
      <TimeColumn
        label="Hour"
        value={hour}
        valueAt={(offset) => wrap(hour + offset, 24)}
        size={24}
        format={twelve ? (of) => String(of % 12 || 12) : pad}
        isOff={(of) => minuteIn(of) === undefined}
        onPick={pickHour}
      />
      <span className="uk-time__colon" aria-hidden>
        :
      </span>
      <TimeColumn
        label="Minute"
        value={minute}
        valueAt={(offset) => minuteAt(minutes, minute, offset)}
        size={minutes.length}
        format={pad}
        isOff={(of) => isOff(hour * 60 + of)}
        onPick={(picked) => onPick(hour * 60 + picked)}
      />
      {twelve && (
        <TimeColumn
          label={locale.halves.join(" / ")}
          value={half}
          valueAt={(offset) => [0, 1][half + offset]}
          size={2}
          format={(of) => locale.halves[of] ?? ""}
          isOff={(of) => hourIn(of) === undefined}
          onPick={(picked) => pickHour(hourIn(picked))}
        />
      )}
    </div>
  );
}
