import type { KeyboardEvent } from "react";
import type { RowWindow } from "../hooks/useRowWindow";
import type { DateLocale } from "../lib/dateLocale";
import { FIRST_YEAR, LAST_YEAR, type Month } from "../lib/days";

/** A year's name and its three rows of months, and the box that shows them (CalendarMonths.css). */
export const YEAR_STEP = 166;
export const YEARS_VIEW = 282;

const QUARTERS = [0, 1, 2];
const COLUMNS = [0, 1, 2, 3];

export interface CalendarMonthsProps {
  list: RowWindow;
  /** The month the calendar is on. */
  active: Month;
  /** The first month that can be picked. */
  first: Month;
  locale: DateLocale;
  onKeyDown: (event: KeyboardEvent) => void;
  onFocus: () => void;
  onPick: (month: Month) => void;
}

/**
 * The months of every year, to jump far; drawn around the years in view.
 * A grid by its roles: a real table cannot place its rows one by one.
 */
export function CalendarMonths({
  list,
  active,
  first,
  locale,
  onKeyDown,
  onFocus,
  onPick,
}: CalendarMonthsProps) {
  const activeRow = Math.floor(active / 12) - FIRST_YEAR;
  const lastRow = LAST_YEAR - FIRST_YEAR;
  const rows = [...new Set([...list.rows, activeRow])].filter((row) => row >= 0 && row <= lastRow);

  const cell = (month: Month) => {
    const off = month < first;
    const year = Math.floor(month / 12);
    return (
      <button
        key={month}
        type="button"
        role="gridcell"
        className="uk-calendar__month"
        tabIndex={month === active ? 0 : -1}
        aria-label={`${locale.months[month % 12]} ${year}`}
        aria-selected={month === active}
        aria-disabled={off || undefined}
        onClick={off ? undefined : () => onPick(month)}
      >
        {locale.shortMonths[month % 12]}
      </button>
    );
  };

  return (
    <div
      ref={list.ref}
      role="grid"
      aria-label="Months"
      className="uk-calendar__years"
      onScroll={list.onScroll}
      onWheel={list.onWheel}
      onTouchMove={list.onWheel}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
    >
      <div role="presentation" style={{ height: (lastRow + 1) * YEAR_STEP }}>
        {rows.map((row) => {
          const year = FIRST_YEAR + row;
          return (
            <div
              key={row}
              role="rowgroup"
              aria-label={String(year)}
              className="uk-calendar__year"
              style={{ top: row * YEAR_STEP }}
            >
              <span className="uk-calendar__year-name">{year}</span>
              {QUARTERS.map((quarter) => (
                <div key={quarter} role="row" className="uk-calendar__months">
                  {COLUMNS.map((column) => cell(year * 12 + quarter * 4 + column))}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
