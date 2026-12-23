import { ChevronDown, ChevronUp } from "lucide-react";
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRowWindow } from "../hooks/useRowWindow";
import type { DateLocale } from "../lib/dateLocale";
import {
  addMonths,
  type Day,
  FIRST_DAY,
  FIRST_YEAR,
  LAST_DAY,
  LAST_YEAR,
  type Month,
  monthOf,
  startOfMonth,
  startOfWeek,
  yearOf,
} from "../lib/days";
import { clamp } from "../lib/math";
import { Button, IconButton } from "./Button";
import { CalendarMonths, YEAR_STEP, YEARS_VIEW } from "./CalendarMonths";
import { CalendarWeeks, WEEK_STEP, WEEKS_VIEW } from "./CalendarWeeks";

export interface CalendarProps {
  value: Day | undefined;
  /** The day to have in view: the value, or the one being typed. */
  shown: Day;
  today: Day;
  /** Days before this one are off. */
  min: Day | undefined;
  locale: DateLocale;
  onPick: (day: Day) => void;
  /** The Today button: picks today, and the calendar stays open to show it. */
  onToday: () => void;
}

const FOCUSED = '[role="grid"] [tabindex="0"]';

/** Weeks, or months for a quick jump, that scroll without end under one header. */
export function Calendar({ value, shown, today, min, locale, onPick, onToday }: CalendarProps) {
  const { weekStart } = locale;
  const first = min ?? FIRST_DAY;
  const origin = startOfWeek(FIRST_DAY, weekStart);
  const weekOf = (day: Day) => Math.floor((day - origin) / 7);
  const monthRow = (month: Month) => weekOf(startOfMonth(month));

  const [active, setActive] = useState(() => clamp(shown, first, LAST_DAY));
  const [jumping, setJumping] = useState(false);
  const weeks = useRowWindow({
    step: WEEK_STEP,
    view: WEEKS_VIEW,
    start: monthRow(monthOf(active)),
  });
  const years = useRowWindow({
    step: YEAR_STEP,
    view: YEARS_VIEW,
    start: yearOf(active) - FIRST_YEAR,
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef(false);

  const month = monthOf(clamp(origin + weeks.middle * 7 + 3, FIRST_DAY, LAST_DAY));
  const year = clamp(FIRST_YEAR + years.middle, FIRST_YEAR, LAST_YEAR);
  const title = jumping ? String(year) : locale.monthYear(startOfMonth(month));

  // biome-ignore lint/correctness/useExhaustiveDependencies: follows only the day to show
  useEffect(() => {
    const day = clamp(shown, first, LAST_DAY);
    setActive(day);
    if (!weeks.shows(weekOf(day))) weeks.moveTo(monthRow(monthOf(day)));
  }, [shown]);

  useLayoutEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    const cell = rootRef.current?.querySelector<HTMLElement>(FOCUSED);
    cell?.focus({ preventScroll: true });
    cell?.closest('[role="grid"]')?.scrollIntoView({ block: "nearest" });
  });

  const focusDay = (day: Day) => {
    focusNext.current = true;
    setActive(clamp(day, first, LAST_DAY));
  };

  const reveal = (day: Day) => {
    if (jumping) years.reveal(yearOf(day) - FIRST_YEAR);
    else weeks.reveal(weekOf(day));
  };

  const onDayKey = (event: KeyboardEvent) => {
    const weekFirst = startOfWeek(active, weekStart);
    const months = event.shiftKey ? 12 : 1;
    const moves: Record<string, Day> = {
      ArrowLeft: active - 1,
      ArrowRight: active + 1,
      ArrowUp: active - 7,
      ArrowDown: active + 7,
      Home: weekFirst,
      End: weekFirst + 6,
      PageUp: addMonths(active, -months),
      PageDown: addMonths(active, months),
    };
    move(event, moves[event.key]);
  };

  const onMonthKey = (event: KeyboardEvent) => {
    const months: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -4,
      ArrowDown: 4,
      Home: -(monthOf(active) % 12),
      End: 11 - (monthOf(active) % 12),
      PageUp: -12,
      PageDown: 12,
    };
    const count = months[event.key];
    move(event, count === undefined ? undefined : addMonths(active, count));
  };

  function move(event: KeyboardEvent, day: Day | undefined) {
    if (day === undefined) return;
    event.preventDefault();
    focusDay(day);
    reveal(clamp(day, first, LAST_DAY));
  }

  const showWeeks = (of: Month) => {
    weeks.startAt(monthRow(of));
    setJumping(false);
  };

  const toggle = () => {
    if (jumping) return showWeeks(month);
    years.startAt(Math.floor(month / 12) - FIRST_YEAR);
    if (monthOf(active) !== month) setActive(clamp(startOfMonth(month), first, LAST_DAY));
    setJumping(true);
  };

  const pickMonth = (picked: Month) => {
    const day = addMonths(active, picked - monthOf(active));
    if (rootRef.current?.querySelector('[role="grid"]')?.contains(document.activeElement)) {
      focusDay(day);
    } else setActive(clamp(day, first, LAST_DAY));
    showWeeks(picked);
  };

  const step = (by: 1 | -1) => {
    if (jumping) {
      const row = years.goal.current ?? year - FIRST_YEAR;
      return years.moveTo(clamp(row + by, 0, LAST_YEAR - FIRST_YEAR));
    }
    const goal = weeks.goal.current;
    const from = goal === null ? month : monthOf(origin + goal * 7 + 6);
    weeks.moveTo(monthRow(clamp(from + by, monthOf(FIRST_DAY), monthOf(LAST_DAY))));
  };

  const span = jumping ? "year" : "month";
  return (
    <div ref={rootRef} className="uk-calendar">
      <div className="uk-calendar__header">
        <Button
          variant="ghost"
          className="uk-calendar__title"
          aria-expanded={jumping}
          aria-description={jumping ? "Back to the weeks" : "Choose a month"}
          onClick={toggle}
        >
          {title}
          {jumping ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </Button>
        {!jumping && (
          <Button
            variant="ghost"
            className="uk-calendar__today"
            disabled={today < first}
            onClick={() => {
              weeks.moveTo(monthRow(monthOf(today)));
              setActive(today);
              onToday();
            }}
          >
            {locale.today}
          </Button>
        )}
        <IconButton
          label={`Previous ${span}`}
          icon={<ChevronUp size={16} />}
          onClick={() => step(-1)}
        />
        <IconButton
          label={`Next ${span}`}
          icon={<ChevronDown size={16} />}
          onClick={() => step(1)}
        />
      </div>
      {jumping ? (
        <CalendarMonths
          list={years}
          active={monthOf(active)}
          first={monthOf(first)}
          locale={locale}
          onKeyDown={onMonthKey}
          onFocus={() => reveal(active)}
          onPick={pickMonth}
        />
      ) : (
        <CalendarWeeks
          list={weeks}
          title={title}
          origin={origin}
          month={month}
          value={value}
          active={active}
          activeRow={weekOf(active)}
          today={today}
          first={first}
          locale={locale}
          onKeyDown={onDayKey}
          onFocus={() => reveal(active)}
          onPick={onPick}
        />
      )}
    </div>
  );
}
