import type { KeyboardEvent } from "react";
import type { RowWindow } from "../hooks/useRowWindow";
import type { DateLocale } from "../lib/dateLocale";
import { type Day, dateOf, LAST_DAY, type Month, monthOf } from "../lib/days";

/** A 36px day and its 2px gap; the box shows six weeks and a half (CalendarWeeks.css). */
export const WEEK_STEP = 38;
export const WEEKS_VIEW = 250;

const DAYS = [0, 1, 2, 3, 4, 5, 6];

export interface CalendarWeeksProps {
  list: RowWindow;
  title: string;
  /** The first day of row 0. */
  origin: Day;
  /** The month in view, drawn brighter. */
  month: Month;
  value: Day | undefined;
  /** The day the keyboard is on. */
  active: Day;
  activeRow: number;
  today: Day;
  /** The first day that can be picked. */
  first: Day;
  locale: DateLocale;
  onKeyDown: (event: KeyboardEvent) => void;
  onFocus: () => void;
  onPick: (day: Day) => void;
}

/**
 * The days, drawn a few weeks around the ones in view, and the week of the keyboard's day.
 * A grid by its roles: a real table cannot place its rows one by one.
 */
export function CalendarWeeks({
  list,
  title,
  origin,
  month,
  value,
  active,
  activeRow,
  today,
  first,
  locale,
  onKeyDown,
  onFocus,
  onPick,
}: CalendarWeeksProps) {
  const lastRow = Math.floor((LAST_DAY - origin) / 7);
  const rows = [...new Set([...list.rows, activeRow])].filter((row) => row >= 0 && row <= lastRow);

  const cell = (day: Day) => {
    const off = day < first || day > LAST_DAY;
    const date = dateOf(day);
    const outside = monthOf(day) !== month;
    return (
      <button
        key={day}
        type="button"
        role="gridcell"
        className="uk-calendar__day"
        tabIndex={day === active ? 0 : -1}
        aria-label={locale.longDay(day)}
        aria-selected={day === value}
        aria-current={day === today ? "date" : undefined}
        aria-disabled={off || undefined}
        data-outside={outside || undefined}
        onClick={off ? undefined : () => onPick(day)}
      >
        {outside && date === 1 && (
          <span className="uk-calendar__month-mark">{locale.shortMonths[monthOf(day) % 12]}</span>
        )}
        {date}
      </button>
    );
  };

  return (
    <div role="grid" aria-label={title} onKeyDown={onKeyDown} onFocus={onFocus}>
      <div role="row" className="uk-calendar__weekdays">
        {DAYS.map((index) => {
          const weekday = (locale.weekStart + index) % 7;
          return (
            <span key={weekday} role="columnheader" aria-label={locale.weekdays[weekday]}>
              {[...(locale.shortWeekdays[weekday] ?? "")].slice(0, 2).join("")}
            </span>
          );
        })}
      </div>
      <div
        ref={list.ref}
        role="rowgroup"
        className="uk-calendar__weeks"
        onScroll={list.onScroll}
        onWheel={list.onWheel}
        onTouchMove={list.onWheel}
      >
        <div role="presentation" style={{ height: (lastRow + 1) * WEEK_STEP }}>
          {rows.map((row) => (
            <div
              key={row}
              role="row"
              className="uk-calendar__week"
              style={{ top: row * WEEK_STEP }}
            >
              {DAYS.map((index) => cell(origin + row * 7 + index))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
