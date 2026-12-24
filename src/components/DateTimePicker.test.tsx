import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DateTimePicker, type DateTimePickerProps } from "./DateTimePicker";

const NOW = "2026-12-23T13:22:00Z";
const onChange = vi.fn();
const onSheetKey = vi.fn();

beforeEach(() => {
  onChange.mockReset();
  onSheetKey.mockReset();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
});
afterEach(() => {
  vi.useRealTimers();
});

function Sheet({ value: initial = null, ...props }: Partial<DateTimePickerProps>) {
  const [value, setValue] = useState(initial);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: stands for a sheet that closes on Escape
    <div onKeyDown={(event) => onSheetKey(event.key)}>
      <DateTimePicker
        label="Send at"
        locale="en-GB"
        timeZone="Europe/Paris"
        {...props}
        value={value}
        onChange={(next) => {
          onChange(next.toISOString());
          setValue(next);
        }}
      />
      <button type="button">Set time</button>
    </div>
  );
}

const CHRISTMAS_EVE = new Date("2026-12-24T07:00:00Z");

const input = (name: "date" | "time") =>
  screen.getByRole<HTMLInputElement>("textbox", { name: `Send at: ${name}` });
const texts = () => [input("date").value, input("time").value];
const day = (name: string) => screen.getByRole("gridcell", { name });
const chosen = (column: string) =>
  screen.getByRole("listbox", { name: column }).querySelector('[aria-selected="true"]')
    ?.textContent;
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const type = (name: "date" | "time", text: string) => {
  act(() => input(name).focus());
  fireEvent.change(input(name), { target: { value: text } });
};
const turn = (column: string, key: string) =>
  fireEvent.keyDown(screen.getByRole("listbox", { name: column }), { key });
const pass = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name });

describe("DateTimePicker", () => {
  test("is open from the start, without a popover", () => {
    const { container } = render(<Sheet value={CHRISTMAS_EVE} />);
    expect(screen.getByRole("group", { name: "Send at" })).toBeTruthy();
    expect(container.querySelector(".uk-picker-field__chevron")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(texts()).toEqual(["Thu 24 Dec 2026", "08:00"]);
    expect(day("Thursday, 24 December 2026").getAttribute("aria-selected")).toBe("true");
    expect([chosen("Hour"), chosen("Minute")]).toEqual(["08", "00"]);
  });

  test("picking a day or a time moves its field and keeps the other", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    fireEvent.click(day("Friday, 25 December 2026"));
    expect(texts()).toEqual(["Fri 25 Dec 2026", "08:00"]);
    turn("Hour", "ArrowDown");
    expect(texts()).toEqual(["Fri 25 Dec 2026", "09:00"]);
    expect(onChange).toHaveBeenLastCalledWith("2026-12-25T08:00:00.000Z");
  });

  test("typing a date moves the calendar at once; Enter takes it", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    type("date", "3 mar 2027");
    expect(day("Wednesday, 3 March 2027").getAttribute("aria-selected")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
    press("Enter");
    expect(onChange).toHaveBeenLastCalledWith("2027-03-03T07:00:00.000Z");
    expect(texts()).toEqual(["Wed 3 Mar 2027", "08:00"]);
  });

  test("typing a time moves the columns at once; leaving the field takes it", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    type("time", "21:41");
    expect([chosen("Hour"), chosen("Minute")]).toEqual(["21", "41"]);
    act(() => screen.getByText("Set time").focus());
    expect(onChange).toHaveBeenLastCalledWith("2026-12-24T20:41:00.000Z");
    expect(texts()).toEqual(["Thu 24 Dec 2026", "21:41"]);
  });

  test("a time picked over a typed date keeps that date", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    type("date", "1 jan 2027");
    turn("Hour", "ArrowDown");
    expect(onChange).toHaveBeenLastCalledWith("2027-01-01T08:00:00.000Z");
    expect(texts()).toEqual(["Fri 1 Jan 2027", "09:00"]);
  });

  test("empty: offers a time and takes one part alone", () => {
    render(<Sheet />);
    expect(texts()).toEqual(["", ""]);
    type("time", "8pm");
    press("Enter");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-23T19:00:00.000Z");
  });

  test("emptied text comes back", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    type("time", "");
    press("Enter");
    expect(onChange).not.toHaveBeenCalled();
    expect(texts()).toEqual(["Thu 24 Dec 2026", "08:00"]);
  });

  test("today, typed or picked, with a time already gone moves to the next 5 minutes", () => {
    render(<Sheet value={CHRISTMAS_EVE} min={new Date(NOW)} />);
    type("date", "today");
    expect([chosen("Hour"), chosen("Minute")]).toEqual(["14", "25"]);
    press("Enter");
    expect(texts()).toEqual(["Wed 23 Dec 2026", "14:25"]);
  });

  test.each([
    { now: "22:56:20", day: "Wed 23 Dec 2026", time: "23:57" },
    { now: "22:59:30", day: "Thu 24 Dec 2026", time: "00:00" },
  ])("today, typed or picked at $now UTC, takes $day $time", ({ now, day: text, time }) => {
    const min = new Date(`2026-12-23T${now}Z`);
    vi.setSystemTime(min);
    render(<Sheet value={CHRISTMAS_EVE} min={min} />);
    fireEvent.click(day("Wednesday, 23 December 2026"));
    expect(texts()).toEqual([text, time]);
    type("date", "today");
    expect([chosen("Hour"), chosen("Minute")]).toEqual(time.split(":"));
    press("Enter");
    expect(texts()).toEqual([text, time]);
  });

  test("a last minute kept on another day steps back to the steps of 5", () => {
    render(
      <Sheet value={new Date("2026-12-23T22:57:00Z")} min={new Date("2026-12-23T22:56:20Z")} />,
    );
    fireEvent.click(day("Thursday, 24 December 2026"));
    expect(texts()).toEqual(["Thu 24 Dec 2026", "23:57"]);
    turn("Minute", "ArrowUp");
    expect(texts()[1]).toBe("23:55");
  });

  test.each([
    { pass: "first", min: "2027-10-31T00:57:20Z", takes: "2027-10-31T01:00:00.000Z" },
    { pass: "second", min: "2027-10-31T01:57:20Z", takes: "2027-10-31T01:58:00.000Z" },
  ])("late in the $pass pass of a repeated hour, it takes $takes", ({ min, takes }) => {
    render(<Sheet value={new Date("2027-10-31T02:00:00Z")} min={new Date(min)} />);
    turn("Hour", "ArrowUp");
    expect(onChange).toHaveBeenCalledExactlyOnceWith(takes);
  });

  test("just before the skipped hour, the last minute stays next to 03", () => {
    render(
      <Sheet value={new Date("2027-03-28T01:00:00Z")} min={new Date("2027-03-28T00:56:20Z")} />,
    );
    turn("Hour", "ArrowUp");
    expect(texts()[1]).toBe("01:57");
    turn("Hour", "ArrowDown");
    expect(texts()[1]).toBe("03:57");
  });

  test("late in the evening, the columns of a passed time offer the last minutes", () => {
    render(
      <Sheet value={new Date("2026-12-23T14:00:00Z")} min={new Date("2026-12-23T22:56:20Z")} />,
    );
    turn("Hour", "ArrowDown");
    expect(texts()).toEqual(["Wed 23 Dec 2026", "23:57"]);
  });

  test("with no time left that day, a column comes back to where it was", () => {
    render(
      <Sheet value={new Date("2026-12-23T22:58:00Z")} min={new Date("2026-12-23T22:59:30Z")} />,
    );
    const minutes = screen.getByRole("listbox", { name: "Minute" });
    fireEvent.pointerDown(minutes, { pointerId: 1, buttons: 1, clientY: 0 });
    fireEvent.pointerMove(minutes, { pointerId: 1, buttons: 1, clientY: 108 });
    fireEvent.pointerUp(minutes, { pointerId: 1, buttons: 0, clientY: 108 });
    expect(onChange).not.toHaveBeenCalled();
    expect(minutes.querySelector<HTMLElement>(".uk-time__strip")?.style.transform).toBe(
      "translateY(0px)",
    );
  });

  test("what cannot be taken is refused with a reason, on its own field", () => {
    render(<Sheet value={new Date("2026-12-23T15:00:00Z")} min={new Date(NOW)} />);
    const invalid = () =>
      (["date", "time"] as const).filter((name) => input(name).getAttribute("aria-invalid"));
    type("date", "21 dec 2026");
    press("Enter");
    expect(screen.getByRole("alert").textContent).toBe("That day has passed.");
    expect(invalid()).toEqual(["date"]);
    type("time", "9:00");
    press("Enter");
    expect(screen.getByRole("alert").textContent).toBe("That time has passed today.");
    expect(invalid()).toEqual(["time"]);
    type("time", "zz");
    press("Enter");
    expect(screen.getByRole("alert").textContent).toBe("Type a time, like 8:30.");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("a value before the minimum shows as passed; an error of the app comes first", () => {
    const passed = { value: new Date("2026-12-22T09:00:00Z"), min: new Date(NOW) };
    const { rerender } = render(<Sheet {...passed} />);
    expect(screen.getByRole("alert").textContent).toBe("That day has passed.");
    rerender(<Sheet {...passed} error="Your server is away." />);
    expect(screen.getByRole("alert").textContent).toBe("Your server is away.");
    const described = input("time").getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)?.textContent).toBe("Your server is away.");
  });

  test("Escape first gives up the typed text, then is the sheet's", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    type("date", "1 jan");
    press("Escape");
    expect(input("date").value).toBe("Thu 24 Dec 2026");
    expect(onSheetKey).not.toHaveBeenCalled();
    press("Escape");
    expect(onSheetKey).toHaveBeenCalledWith("Escape");
  });

  test("Down goes from each field into its side; digits go back to that field", () => {
    render(<Sheet value={CHRISTMAS_EVE} />);
    input("date").focus();
    press("ArrowDown");
    expect(document.activeElement).toBe(day("Thursday, 24 December 2026"));
    press("2");
    expect(document.activeElement).toBe(input("date"));
    input("time").focus();
    press("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("listbox", { name: "Hour" }));
    press("9");
    expect(document.activeElement).toBe(input("time"));
  });

  test("arrows in the calendar keep the weeks in view of a parent that scrolls", () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<Sheet value={CHRISTMAS_EVE} />);
    act(() => day("Thursday, 24 December 2026").focus());
    press("ArrowDown");
    expect(document.activeElement).toBe(day("Thursday, 31 December 2026"));
    expect(scroll.mock.contexts).toEqual([screen.getByRole("grid")]);
    expect(scroll).toHaveBeenCalledWith({ block: "nearest" });
    scroll.mockRestore();
  });

  test("a repeated hour asks which one, and keeps the choice while the time moves", () => {
    render(<Sheet value={new Date("2027-10-31T00:30:00Z")} />);
    expect(pass("First, GMT+2").checked).toBe(true);
    fireEvent.click(pass("Second, GMT+1"));
    expect(onChange).toHaveBeenLastCalledWith("2027-10-31T01:30:00.000Z");
    turn("Minute", "ArrowDown");
    expect(onChange).toHaveBeenLastCalledWith("2027-10-31T01:35:00.000Z");
    type("time", "2:10");
    press("Enter");
    expect(onChange).toHaveBeenLastCalledWith("2027-10-31T01:10:00.000Z");
    expect(pass("Second, GMT+1").checked).toBe(true);
    turn("Hour", "ArrowDown");
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  test("a skipped hour, typed, says where it lands", () => {
    render(<Sheet value={new Date("2027-03-28T00:30:00Z")} />);
    type("time", "2:30");
    expect(screen.getByRole("status").textContent).toBe(
      "The clocks skip 02:30 that day: it becomes 03:30.",
    );
    press("Enter");
    expect(texts()).toEqual(["Sun 28 Mar 2027", "03:30"]);
  });

  test.each([
    { from: "01:30", instant: "2027-03-28T00:30:00Z", rows: 1 },
    { from: "04:30", instant: "2027-03-28T02:30:00Z", rows: -2 },
  ])("a column dragged from $from never settles on the skipped hour", ({ instant, rows }) => {
    document.documentElement.dataset.motion = "reduced";
    render(<Sheet value={new Date(instant)} />);
    const hours = screen.getByRole("listbox", { name: "Hour" });
    const at = (clientY: number) => ({ pointerId: 1, buttons: 1, clientY });
    fireEvent.pointerDown(hours, at(0));
    fireEvent.pointerMove(hours, at(-36 * rows));
    fireEvent.pointerUp(hours, { ...at(-36 * rows), buttons: 0 });
    delete document.documentElement.dataset.motion;
    expect(chosen("Hour")).toBe("03");
    expect(screen.queryByText(/The clocks skip/)).toBeNull();
  });

  test("12 hours: AM and PM in the field and in a column of their own", () => {
    render(<Sheet value={CHRISTMAS_EVE} locale="en-US" />);
    expect(input("time").value).toBe("8:00 AM");
    turn("AM / PM", "ArrowDown");
    expect(input("time").value).toBe("8:00 PM");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-24T19:00:00.000Z");
  });

  test("disabled: the fields and the picker are off", () => {
    const { container } = render(<Sheet value={CHRISTMAS_EVE} disabled />);
    expect(input("date").disabled && input("time").disabled).toBe(true);
    expect(container.querySelector(".uk-date-time-picker__box")?.hasAttribute("inert")).toBe(true);
  });
});
