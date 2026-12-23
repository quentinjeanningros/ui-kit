import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DateTimeField, type DateTimeFieldProps } from "./DateTimeField";

const NOW = "2026-12-23T13:22:00Z";
const onChange = vi.fn();

beforeEach(() => {
  onChange.mockReset();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
});
afterEach(() => {
  vi.useRealTimers();
});

function Field({ value: initial = null, ...props }: Partial<DateTimeFieldProps>) {
  const [value, setValue] = useState(initial);
  return (
    <DateTimeField
      label="Send later"
      locale="en-GB"
      timeZone="Europe/Paris"
      {...props}
      value={value}
      onChange={(next) => {
        onChange(next?.toISOString() ?? null);
        setValue(next);
      }}
    />
  );
}

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Send later" });
const pick = (name: string) => fireEvent.click(screen.getByRole("gridcell", { name }));
const press = (name: string, key: string) =>
  fireEvent.keyDown(screen.getByRole("listbox", { name }), { key });
const enter = (text: string) => {
  input().focus();
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.keyDown(input(), { key: "Enter" });
};

describe("DateTimeField", () => {
  test("shows the day and time in the zone; a pick keeps the other part and stays open", () => {
    const { container } = render(<Field value={new Date("2026-12-24T07:00:00Z")} />);
    expect(container.querySelector(".uk-picker-field__chevron")).toBeTruthy();
    expect(input().value).toBe("Thu 24 Dec 2026 · 08:00");
    fireEvent.click(input());
    pick("Friday, 25 December 2026");
    expect(input().value).toBe("Fri 25 Dec 2026 · 08:00");
    press("Hour", "ArrowDown");
    expect(input().value).toBe("Fri 25 Dec 2026 · 09:00");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-25T08:00:00.000Z");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  test("typed: both parts, or one that keeps the other", () => {
    render(<Field />);
    enter("tomorrow 8pm");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-24T19:00:00.000Z");
    enter("9:41");
    expect(input().value).toBe("Thu 24 Dec 2026 · 09:41");
    enter("1 jan 2027");
    expect(input().value).toBe("Fri 1 Jan 2027 · 09:41");
  });

  test("today with a time already gone moves to the next 5 minutes", () => {
    render(<Field value={new Date("2026-12-24T07:00:00Z")} min={new Date(NOW)} />);
    fireEvent.click(input());
    pick("Wednesday, 23 December 2026");
    expect(input().value).toBe("Wed 23 Dec 2026 · 14:25");
    press("Hour", "ArrowUp");
    expect(input().value).toBe("Wed 23 Dec 2026 · 23:25");
  });

  test("a passed day and a passed time each have their message", () => {
    render(<Field min={new Date(NOW)} />);
    enter("21 dec 2026 8:00");
    expect(screen.getByRole("alert").textContent).toBe("That day has passed.");
    enter("today 8:00");
    expect(screen.getByRole("alert").textContent).toBe("That time has passed today.");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("clocks going forward: the skipped hour is off, and typed it lands after", () => {
    render(<Field value={new Date("2027-03-28T00:30:00Z")} />);
    fireEvent.click(input());
    press("Hour", "ArrowDown");
    expect(input().value).toBe("Sun 28 Mar 2027 · 03:30");
    press("Hour", "ArrowUp");
    expect(input().value).toBe("Sun 28 Mar 2027 · 01:30");
    fireEvent.change(input(), { target: { value: "28 mar 2027 2:30" } });
    expect(screen.getByRole("status").textContent).toBe(
      "The clocks skip 02:30 that day: it becomes 03:30.",
    );
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith("2027-03-28T01:30:00.000Z");
  });

  test("clocks going back: asks which of the two, and keeps it while the time moves", () => {
    render(<Field value={new Date("2027-10-31T00:30:42Z")} />);
    fireEvent.click(input());
    const choice = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name });
    expect(choice("First, GMT+2").checked).toBe(true);
    fireEvent.click(choice("Second, GMT+1"));
    expect(onChange).toHaveBeenLastCalledWith("2027-10-31T01:30:00.000Z");
    press("Minute", "ArrowDown");
    expect(onChange).toHaveBeenLastCalledWith("2027-10-31T01:35:00.000Z");
    press("Hour", "ArrowDown");
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  test("between the two passes, only the one to come can be picked", () => {
    render(
      <Field value={new Date("2027-10-31T03:00:00Z")} min={new Date("2027-10-31T00:50:00Z")} />,
    );
    enter("2:30");
    expect(onChange).toHaveBeenLastCalledWith("2027-10-31T01:30:00.000Z");
    fireEvent.click(input());
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "First, GMT+2" }).disabled).toBe(
      true,
    );
  });
});
