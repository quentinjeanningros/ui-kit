import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DateField, type DateFieldProps } from "./DateField";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
});
afterEach(() => {
  vi.useRealTimers();
});

const onChange = vi.fn();
beforeEach(() => onChange.mockReset());

function Field({ value: initial = "2026-12-24", ...props }: Partial<DateFieldProps>) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <DateField
        label="Send on"
        locale="en-GB"
        {...props}
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Send on" });
const day = (name: string) => screen.getByRole("gridcell", { name });
const press = (key: string, init: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
const focused = () => document.activeElement?.getAttribute("aria-label");
const type = (text: string) => fireEvent.change(input(), { target: { value: text } });

function enterCalendar() {
  input().focus();
  press("ArrowDown");
}

describe("DateField", () => {
  test("shows the day in the locale, closed", () => {
    render(<Field />);
    expect(input().value).toBe("Thu 24 Dec 2026");
    expect(input().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("a click opens the calendar and leaves the focus in the text", () => {
    render(<Field />);
    fireEvent.click(input());
    expect(screen.getByRole("dialog", { name: "Send on: calendar" })).toBeTruthy();
    expect(document.activeElement).toBe(input());
    expect(day("Thursday, 24 December 2026").getAttribute("aria-selected")).toBe("true");
    expect(day("Wednesday, 23 December 2026").getAttribute("aria-current")).toBe("date");
  });

  test("draws only the weeks around the ones in view, and more as it scrolls", () => {
    render(<Field />);
    fireEvent.click(input());
    const drawn = screen.getAllByRole("gridcell").length;
    expect(drawn).toBeLessThanOrEqual(14 * 7);
    expect(screen.queryByRole("gridcell", { name: "Tuesday, 15 June 2027" })).toBeNull();
    const weeks = screen.getAllByRole("rowgroup")[0];
    if (!weeks) throw new Error("no weeks");
    weeks.scrollTop += 24 * 38;
    fireEvent.scroll(weeks);
    expect(day("Tuesday, 15 June 2027")).toBeTruthy();
    expect(screen.getByRole("button", { name: "June 2027" })).toBeTruthy();
    expect(screen.getAllByRole("gridcell").length).toBeLessThanOrEqual(14 * 7);
  });

  test("Down enters it; arrows, Home, End and Page keys move the day, Enter's click picks", () => {
    render(<Field />);
    enterCalendar();
    expect(focused()).toBe("Thursday, 24 December 2026");
    press("ArrowRight");
    expect(focused()).toBe("Friday, 25 December 2026");
    press("ArrowDown");
    expect(focused()).toBe("Friday, 1 January 2027");
    press("Home");
    expect(focused()).toBe("Monday, 28 December 2026");
    press("End");
    expect(focused()).toBe("Sunday, 3 January 2027");
    press("PageDown");
    expect(focused()).toBe("Wednesday, 3 February 2027");
    press("PageUp", { shiftKey: true });
    expect(focused()).toBe("Tuesday, 3 February 2026");
    fireEvent.click(document.activeElement ?? document.body);
    expect(onChange).toHaveBeenCalledWith("2026-02-03");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  test("days before the minimum are off, and the keyboard stops at it", () => {
    render(<Field min="2026-12-23" />);
    enterCalendar();
    const off = day("Tuesday, 22 December 2026");
    expect(off.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(off);
    expect(onChange).not.toHaveBeenCalled();
    press("ArrowUp");
    expect(focused()).toBe("Wednesday, 23 December 2026");
    press("ArrowLeft");
    expect(focused()).toBe("Wednesday, 23 December 2026");
  });

  test("the week starts on the locale's first day, or the one asked", () => {
    const { rerender } = render(<Field locale="en-US" />);
    fireEvent.click(input());
    const first = () => screen.getAllByRole("columnheader")[0]?.getAttribute("aria-label");
    expect(first()).toBe("Sunday");
    rerender(<Field locale="en-US" weekStart={6} />);
    expect(first()).toBe("Saturday");
    rerender(<Field locale="fr-FR" />);
    expect(first()).toBe("lundi");
  });

  test("typed text moves the calendar, and Enter takes it", () => {
    render(<Field />);
    input().focus();
    type("3 mar 2027");
    expect(day("Wednesday, 3 March 2027").getAttribute("aria-selected")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
    press("Enter");
    expect(onChange).toHaveBeenCalledWith("2027-03-03");
    expect(input().value).toBe("Wed 3 Mar 2027");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("text that is no date, or too early, is refused with a reason", () => {
    render(<Field min="2026-12-23" />);
    input().focus();
    type("zzz");
    press("Enter");
    expect(screen.getByRole("alert").textContent).toBe("Type a date, like 24 Dec.");
    expect(input().getAttribute("aria-invalid")).toBe("true");
    type("21 dec 2026");
    expect(screen.queryByRole("alert")).toBeNull();
    press("Enter");
    expect(screen.getByRole("alert").textContent).toBe("That day has passed.");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input());
    expect(input().value).toBe("Thu 24 Dec 2026");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("Escape closes and forgets what was typed", () => {
    render(<Field />);
    input().focus();
    type("1 jan");
    press("Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(input().value).toBe("Thu 24 Dec 2026");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("leaving the field takes the typed date; emptied text gives null", () => {
    render(<Field />);
    input().focus();
    type("tomorrow");
    act(() => screen.getByText("Elsewhere").focus());
    expect(onChange).toHaveBeenLastCalledWith("2026-12-24");
    expect(screen.queryByRole("dialog")).toBeNull();
    input().focus();
    type("");
    press("Enter");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input().placeholder).toBe("Pick a date");
  });

  test("the month name jumps by month and year, and a month goes back to its weeks", () => {
    render(<Field min="2026-12-23" />);
    fireEvent.click(input());
    fireEvent.click(screen.getByRole("button", { name: "December 2026" }));
    const months = screen.getByRole("grid", { name: "Months" });
    expect(months).toBeTruthy();
    expect(day("November 2026").getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(day("March 2027"));
    expect(screen.getByRole("button", { name: "March 2027" })).toBeTruthy();
    expect(day("Wednesday, 24 March 2027")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("months go by the keyboard too, and the focus follows", () => {
    render(<Field />);
    fireEvent.click(input());
    fireEvent.click(screen.getByRole("button", { name: "December 2026" }));
    day("December 2026").focus();
    press("ArrowRight");
    expect(focused()).toBe("January 2027");
    press("ArrowDown");
    expect(focused()).toBe("May 2027");
    fireEvent.click(document.activeElement ?? document.body);
    expect(focused()).toBe("Monday, 24 May 2027");
  });

  test("Today picks today and stays open; it is off when the minimum is later", () => {
    const { unmount } = render(<Field />);
    fireEvent.click(input());
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(onChange).toHaveBeenCalledWith("2026-12-23");
    expect(screen.getByRole("dialog")).toBeTruthy();
    unmount();
    render(<Field min="2027-01-01" value="2027-01-05" />);
    fireEvent.click(input());
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Today" }).disabled).toBe(true);
  });

  test("a value before the minimum shows as passed; an error of the app comes first", () => {
    const { rerender } = render(<Field value="2026-12-21" min="2026-12-23" />);
    expect(screen.getByRole("alert").textContent).toBe("That day has passed.");
    rerender(<Field min="2026-12-23" error="Taken." />);
    expect(screen.getByRole("alert").textContent).toBe("Taken.");
    const described = input().getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)?.textContent).toBe("Taken.");
  });

  test("disabled: never opens", () => {
    const { container } = render(<Field disabled />);
    expect(input().disabled).toBe(true);
    const row = container.querySelector(".uk-picker-field__row");
    if (row) fireEvent.click(row);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("the 1st is a plain number in and out of the month in view, named in full", () => {
    render(<Field />);
    fireEvent.click(input());
    const first = () => day("Friday, 1 January 2027");
    expect(first().hasAttribute("data-outside")).toBe(true);
    expect(first().innerHTML).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    const weeks = first().closest('[role="rowgroup"]');
    if (weeks) fireEvent.scroll(weeks);
    expect(first().hasAttribute("data-outside")).toBe(false);
    expect(first().innerHTML).toBe("1");
  });

  test("the states of a day change its colours only, never its box or its type", () => {
    const css = readFileSync("src/components/Calendar.css", "utf8");
    const states = [...css.matchAll(/([^{}]*\.uk-calendar__day[^{}]*[[:][^{}]*)\{([^{}]*)\}/g)]
      .filter(([, selector = ""]) => /\.uk-calendar__day(?:, [^)]*\))?[[:]/.test(selector))
      .flatMap(([, , body = ""]) => [...body.matchAll(/([\w-]+):/g)].map(([, name]) => name));
    const paint = /^(color|background|box-shadow|opacity|cursor|outline|outline-offset)$/;
    expect(states.length).toBeGreaterThan(8);
    expect(states.filter((name) => !paint.test(name ?? ""))).toEqual([]);
  });
});
