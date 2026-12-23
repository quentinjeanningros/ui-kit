import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { type KeyboardEvent, useId, useRef } from "react";
import { type TypedText, useTypedText } from "../hooks/useTypedText";
import { type DateLocaleOptions, dateLocale } from "../lib/dateLocale";
import { dateTimePlan } from "../lib/dateTimePlan";
import type { Day } from "../lib/days";
import { joinIds } from "../lib/merge";
import { parseTypedDate, parseTypedTime } from "../lib/typedDate";
import { systemZone, type WallTime } from "../lib/zone";
import { DateTimePanel } from "./DateTimePanel";
import { PickerRow } from "./PickerRow";

export interface DateTimePickerProps extends DateLocaleOptions {
  /** Accessible name, e.g. "Send at". */
  label: string;
  /** An instant, so that an hour the clocks go through twice is never in doubt. Null when empty. */
  value: Date | null;
  /** The first instant that can be picked: now, for a plan. Without it, any can. */
  min?: Date;
  /** IANA name, e.g. "Europe/Paris". Default: the system's. */
  timeZone?: string;
  disabled?: boolean;
  /** Message below the fields, which turn red. */
  error?: string;
  /** Shown when the value, or a typed day, is before the day of `min`. */
  minMessage?: string;
  /** Shown when the value, or a typed time, is before `min` on its day. */
  minTimeMessage?: string;
  onChange: (value: Date) => void;
}

const DAY_STOP = '[role="grid"] [tabindex="0"]';
const TIME_STOP = '[role="listbox"]';

/**
 * A day and a time picked in place, always open: two fields to type in, over the weeks and the
 * time. Typing moves the picker, and Enter or leaving the field confirms; emptied text comes back.
 * It is as wide as its parent, with the time below the weeks when that is narrow.
 */
export function DateTimePicker({
  label,
  value,
  min,
  timeZone: zone = systemZone(),
  disabled = false,
  error,
  minMessage = "That day has passed.",
  minTimeMessage = "That time has passed today.",
  onChange,
  ...localeOptions
}: DateTimePickerProps) {
  const locale = dateLocale(localeOptions);
  const plan = dateTimePlan({ value, min, zone });
  const { wall, shown, today, firstDay, expired } = plan;
  const messages = { day: minMessage, time: minTimeMessage };
  const messageId = `${useId()}-message`;
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const change = (picked: WallTime) => onChange(new Date(plan.instantOf(picked)));
  const withDay = (day: Day) => plan.upcoming({ day, minutes: shown.minutes });
  const withTime = (minutes: number) => ({ day: shown.day, minutes });

  const date = useTypedText({
    read: (text) => parseTypedDate(text, locale, today, firstDay),
    unreadable: "Type a date, like 24 Dec.",
    refuse: (day) => (firstDay !== undefined && day < firstDay ? minMessage : undefined),
    onCommit: (day) => {
      if (day !== null) change(withDay(day));
    },
  });
  const time = useTypedText({
    read: (text) => parseTypedTime(text, locale),
    unreadable: "Type a time, like 8:30.",
    refuse: (minutes) => {
      const passed = plan.passed(withTime(minutes));
      return passed && messages[passed];
    },
    onCommit: (minutes) => {
      if (minutes !== null) change(withTime(minutes));
    },
  });

  const typedDay = date.usable === undefined ? undefined : withDay(date.usable);
  const typedTime = time.usable === undefined ? undefined : withTime(time.usable);
  const refused = date.refused ?? time.refused;
  const message = refused ?? error ?? (expired && messages[expired]);
  const wrong = refused === undefined && error === undefined ? expired : undefined;

  const pick = (picked: WallTime) => {
    date.forget();
    time.forget();
    change(picked);
  };

  /** With text being typed, Enter and Escape are for it, not for the sheet around the picker. */
  const onFieldKey = (typed: TypedText, stop: string) => (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      boxRef.current?.querySelector<HTMLElement>(stop)?.focus();
    }
    if (typed.draft === null || (event.key !== "Enter" && event.key !== "Escape")) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") typed.confirm();
    else typed.forget();
  };

  /** Digits typed in the picker go to the text of that side: it is selected, so they replace it. */
  const onBoxKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!/^\d$/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
    const onTime = event.target instanceof Element && event.target.closest(TIME_STOP);
    const field = onTime ? timeRef.current : dateRef.current;
    field?.focus();
    field?.select();
  };

  const describedBy = joinIds(message && messageId);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a frame of its own
    <div className="uk-date-time-picker" role="group" aria-label={label}>
      <div>
        <div className="uk-date-time-picker__fields">
          <PickerRow
            ref={dateRef}
            icon={<CalendarIcon size={16} aria-hidden />}
            text={wall ? locale.day(wall.day) : ""}
            typed={date}
            invalid={Boolean(date.refused ?? error) || wrong === "day"}
            disabled={disabled}
            placeholder="Pick a date"
            aria-label={`${label}: date`}
            aria-describedby={describedBy}
            onKeyDown={onFieldKey(date, DAY_STOP)}
          />
          <PickerRow
            ref={timeRef}
            icon={<Clock size={16} aria-hidden />}
            text={wall ? locale.time(wall.minutes) : ""}
            typed={time}
            mono
            invalid={Boolean(time.refused ?? error) || wrong === "time"}
            disabled={disabled}
            placeholder="Pick a time"
            aria-label={`${label}: time`}
            aria-describedby={describedBy}
            onKeyDown={onFieldKey(time, TIME_STOP)}
          />
        </div>
        {message && (
          <p id={messageId} className="uk-picker-field__message" role="alert">
            {message}
          </p>
        )}
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: only passes keys on to the fields */}
      <div
        ref={boxRef}
        className="uk-date-time-picker__box"
        inert={disabled}
        onKeyDown={onBoxKey}
        onMouseDown={(event) => event.preventDefault()}
      >
        <DateTimePanel
          plan={plan}
          typed={typedDay ?? typedTime}
          locale={locale}
          onPick={pick}
          onPickPass={(picked) => onChange(new Date(picked))}
        />
      </div>
    </div>
  );
}
