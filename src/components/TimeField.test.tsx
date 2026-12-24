import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { TimeField, type TimeFieldProps } from "./TimeField";

const onChange = vi.fn();
beforeEach(() => onChange.mockReset());

function Field({ value: initial = "08:00", ...props }: Partial<TimeFieldProps>) {
  const [value, setValue] = useState(initial);
  return (
    <TimeField
      label="Send at"
      locale="en-GB"
      {...props}
      value={value}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Send at" });
const column = (name: string) => screen.getByRole("listbox", { name });
const chosen = (name: string) => column(name).querySelector('[aria-selected="true"]')?.textContent;
const press = (name: string, key: string) => fireEvent.keyDown(column(name), { key });
const type = (text: string) => fireEvent.change(input(), { target: { value: text } });

describe("TimeField", () => {
  test("shows the time on the locale's clock, or the one asked", () => {
    const { rerender } = render(<Field value="20:05" />);
    expect(input().value).toBe("20:05");
    rerender(<Field value="20:05" locale="en-US" />);
    expect(input().value).toBe("8:05 PM");
    rerender(<Field value="20:05" locale="en-US" hours={24} />);
    expect(input().value).toBe("20:05");
  });

  test("Down enters the hours; arrows move a column round and round", () => {
    render(<Field value="23:55" />);
    input().focus();
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(document.activeElement).toBe(column("Hour"));
    press("Hour", "ArrowDown");
    expect(input().value).toBe("00:55");
    press("Minute", "ArrowDown");
    expect(input().value).toBe("00:00");
    press("Minute", "ArrowUp");
    press("Hour", "ArrowUp");
    expect(input().value).toBe("23:55");
    const active = column("Hour").getAttribute("aria-activedescendant") ?? "";
    expect(document.getElementById(active)?.textContent).toBe("23");
  });

  test("the wheel moves one row per notch and a click picks a row", () => {
    render(<Field />);
    fireEvent.click(input());
    fireEvent.wheel(column("Hour"), { deltaY: 120 });
    expect(input().value).toBe("09:00");
    fireEvent.click(within(column("Minute")).getByText("10"));
    expect(input().value).toBe("09:10");
  });

  test("typed minutes can be any, and the columns show them between the steps", () => {
    render(<Field />);
    input().focus();
    type("8:37");
    expect(chosen("Minute")).toBe("37");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("08:37");
    fireEvent.click(input());
    press("Minute", "ArrowDown");
    expect(input().value).toBe("08:40");
  });

  test("AM and PM are a short column, and the hours cross noon", () => {
    render(<Field locale="en-US" value="11:00" />);
    fireEvent.click(input());
    press("AM / PM", "ArrowUp");
    expect(input().value).toBe("11:00 AM");
    press("Hour", "ArrowDown");
    expect(input().value).toBe("12:00 PM");
    press("AM / PM", "ArrowUp");
    expect(input().value).toBe("12:00 AM");
    expect(onChange).toHaveBeenLastCalledWith("00:00");
  });

  test("times before the minimum are off and skipped", () => {
    render(<Field value="14:30" min="14:20" />);
    fireEvent.click(input());
    press("Minute", "ArrowUp");
    press("Minute", "ArrowUp");
    expect(input().value).toBe("14:20");
    press("Minute", "ArrowUp");
    expect(input().value).toBe("14:55");
    press("Hour", "ArrowUp");
    expect(input().value).toBe("23:55");
    press("Hour", "ArrowDown");
    expect(input().value).toBe("14:55");
  });

  test.each([
    { min: "23:57", value: "23:00" },
    { min: "14:57", value: "14:00" },
  ])("from $min on, the columns offer that minute, as typing does", ({ min, value }) => {
    render(<Field value={value} min={min} />);
    fireEvent.click(input());
    press("Minute", "ArrowDown");
    expect(input().value).toBe(min);
    const [hour] = min.split(":");
    type(`${hour}:59`);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(input().value).toBe(`${hour}:59`);
    fireEvent.click(input());
    press("Minute", "ArrowUp");
    expect(input().value).toBe(min);
  });

  test("Down from the last minute goes round to the only other one left", () => {
    render(<Field value="14:59" min="14:57" />);
    fireEvent.click(input());
    press("Minute", "ArrowDown");
    expect(input().value).toBe("14:57");
    onChange.mockReset();
    press("Minute", "ArrowDown");
    press("Minute", "ArrowUp");
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([
    { min: "23:57", value: "08:00", key: "ArrowDown", takes: "11:57 PM" },
    { min: "23:57", value: "23:00", key: "ArrowUp", takes: "11:00 PM" },
    { min: "11:57", value: "20:00", key: "ArrowUp", takes: "11:57 AM" },
    { min: "12:57", value: "00:00", key: "ArrowDown", takes: "12:57 PM" },
  ])("on 12 hours from $min on, $key in AM / PM at $value gives $takes", (row) => {
    render(<Field value={row.value} min={row.min} locale="en-US" />);
    fireEvent.click(input());
    press("AM / PM", row.key);
    expect(input().value).toBe(row.takes);
  });

  test("the last hour of the day is offered, with its last minutes", () => {
    render(<Field value="08:00" min="23:57" />);
    fireEvent.click(input());
    press("Hour", "ArrowUp");
    expect(input().value).toBe("23:57");
    expect(row("Minute", "55").getAttribute("aria-disabled")).toBe("true");
  });

  test("an hour picked moves the minutes to the first that is not off", () => {
    render(<Field value="15:00" min="14:20" />);
    fireEvent.click(input());
    press("Hour", "ArrowUp");
    expect(input().value).toBe("14:20");
  });

  test("a passed time says so and is not taken when typed", () => {
    render(<Field value="15:00" min="14:20" />);
    input().focus();
    type("7:30");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(screen.getByRole("alert").textContent).toBe("That time has passed today.");
    expect(onChange).not.toHaveBeenCalled();
  });
});

const ROW = 36;
const SLOW_MS = 1000;

/** A pointer event at a height and a time, which happy-dom's own cannot be given. */
function pointer(target: Element, kind: string, y: number, time: number, init: object = {}) {
  const event = new PointerEvent(`pointer${kind}`, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    button: 0,
    buttons: kind === "up" || kind === "cancel" ? 0 : 1,
    clientY: y,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: 1000 + time });
  fireEvent(target, event);
}

const row = (name: string, text: string) => within(column(name)).getByText(text);
const strip = (name: string) => column(name).querySelector<HTMLElement>(".uk-time__strip");
const middle = (name: string) => column(name).querySelector("[data-middle]")?.textContent;

/** Pulls a column by a number of rows, up for later values, and lets go. */
function drag(name: string, rows: number, stepMs = SLOW_MS, pointerType = "mouse") {
  const target = column(name);
  const y = (part: number) => 90 - rows * ROW * part;
  pointer(target, "down", y(0), 0, { pointerType });
  pointer(target, "move", y(0.5), stepMs, { pointerType });
  pointer(target, "move", y(1), 2 * stepMs, { pointerType });
  pointer(target, "up", y(1), 2 * stepMs + (stepMs === SLOW_MS ? SLOW_MS : 0), { pointerType });
}

describe("Dragging a time column", () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion;
  });

  const open = (props: Partial<TimeFieldProps> = {}) => {
    render(<Field {...props} />);
    fireEvent.click(input());
  };

  test.each(["mouse", "touch", "pen"])("a %s pulls it, and it settles on a value", (type) => {
    open();
    drag("Hour", 2.3, SLOW_MS, type);
    expect(input().value).toBe("10:00");
    expect(strip("Hour")?.style.transform).toBe("translateY(-72px)");
    drag("Minute", -1.6, SLOW_MS, type);
    expect(input().value).toBe("10:50");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  test("it follows the pointer, captured, and the value waits for the release", () => {
    const capture = vi.spyOn(Element.prototype, "setPointerCapture");
    open();
    pointer(row("Hour", "08"), "down", 90, 0);
    expect(capture.mock.contexts).toEqual([column("Hour")]);
    pointer(column("Hour"), "move", 90 - 5.25 * ROW, 500);
    expect(strip("Hour")?.style.transform).toBe("translateY(-189px)");
    expect(strip("Hour")?.dataset.slides).toBeUndefined();
    expect(middle("Hour")).toBe("13");
    expect(chosen("Hour")).toBe("08");
    expect(onChange).not.toHaveBeenCalled();
    pointer(column("Hour"), "up", 90 - 5.25 * ROW, 1000);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("13:00");
    expect(chosen("Hour")).toBe("13");
    capture.mockRestore();
  });

  test("a press that does not move picks the row pressed, once", () => {
    open();
    const target = row("Hour", "10");
    pointer(target, "down", 160, 0);
    pointer(column("Hour"), "move", 158, 20);
    pointer(column("Hour"), "up", 158, 40);
    fireEvent.click(column("Hour"), { detail: 1 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("10:00");
  });

  test("the click that ends a drag picks nothing more", () => {
    open();
    const target = row("Hour", "10");
    pointer(target, "down", 160, 0);
    pointer(column("Hour"), "move", 160 - ROW, SLOW_MS);
    pointer(column("Hour"), "up", 160 - ROW, 2 * SLOW_MS);
    fireEvent.click(target, { detail: 1 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("09:00");
  });

  test("a quick release carries on, a little", () => {
    open();
    drag("Hour", 2, 25);
    expect(input().value).toBe("14:00");
    expect(strip("Hour")?.dataset.slides).toBe("glide");
    drag("Hour", -2, 1);
    expect(input().value).toBe("04:00");
  });

  test("under reduced motion it goes straight to the value", () => {
    document.documentElement.dataset.motion = "reduced";
    open();
    drag("Hour", 2, 25);
    expect(input().value).toBe("10:00");
  });

  test.each([
    { let: "minutes at 05", value: "14:30", column: "Minute", rows: -5, settles: "14:20" },
    { let: "minutes at 15", value: "14:55", column: "Minute", rows: 4, settles: "14:20" },
    { let: "hours at 12", value: "15:30", column: "Hour", rows: -3, settles: "14:30" },
    { let: "hours at 05", value: "15:30", column: "Hour", rows: -10, settles: "14:30" },
    {
      let: "hours at 01, past midnight",
      value: "23:30",
      column: "Hour",
      rows: 2,
      settles: "14:30",
    },
  ])("$let, from 14:20 on, settle on the closest time, not round the wheel", (row) => {
    open({ value: row.value, min: "14:20" });
    drag(row.column, row.rows);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(row.settles);
    expect(chosen(row.column)).toBe(middle(row.column));
  });

  test("dragged from 23:57 on, the minutes settle on that one", () => {
    open({ value: "23:30", min: "23:57" });
    drag("Minute", 2);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("23:57");
    expect(chosen("Minute")).toBe(middle("Minute"));
  });

  test.each([-3, 1, 3])("from 23:59 on, 23:58 dragged by %i settles on it", (rows) => {
    open({ value: "23:58", min: "23:59" });
    drag("Minute", rows);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("23:59");
    expect(chosen("Minute")).toBe(middle("Minute"));
  });

  test("a minimum that reaches the last minutes during a drag counts at the release", () => {
    const { rerender } = render(
      <TimeField label="Send at" value="14:50" min="14:50" onChange={onChange} />,
    );
    fireEvent.click(input());
    pointer(column("Minute"), "down", 90, 0);
    pointer(column("Minute"), "move", 90 - ROW, 500);
    rerender(<TimeField label="Send at" value="14:50" min="14:56" onChange={onChange} />);
    pointer(column("Minute"), "up", 90 - ROW, 2000);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("14:56");
  });

  test("a whole turn lands on the same value without going back", () => {
    open();
    drag("Hour", 24);
    expect(onChange).not.toHaveBeenCalled();
    expect(strip("Hour")?.style.transform).toBe(`translateY(${-24 * ROW}px)`);
  });

  test("AM and PM stop at their ends", () => {
    open({ locale: "en-US" });
    drag("AM / PM", 5);
    expect(input().value).toBe("8:00 PM");
    expect(strip("AM / PM")?.style.transform).toBe("translateY(-36px)");
  });

  test("a cancelled drag goes back", () => {
    open();
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 0, 100);
    pointer(column("Hour"), "cancel", 0, 120);
    expect(strip("Hour")?.style.transform).toBe("translateY(0px)");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("keys and the wheel wait for the end of a drag", () => {
    open();
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 60, 100);
    press("Hour", "ArrowDown");
    fireEvent.wheel(column("Hour"), { deltaY: 120 });
    expect(onChange).not.toHaveBeenCalled();
    pointer(column("Hour"), "up", 90, 2000);
    press("Hour", "ArrowDown");
    expect(input().value).toBe("09:00");
  });

  test("a quick release takes AM to PM and back, as a slow one does", () => {
    open({ locale: "en-US" });
    drag("AM / PM", 1, 25);
    expect(input().value).toBe("8:00 PM");
    drag("AM / PM", -1, 25);
    expect(input().value).toBe("8:00 AM");
  });

  test("a second finger neither moves nor ends the drag of the first", () => {
    open();
    const second = { pointerId: 2, pointerType: "touch" };
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 90 - ROW, 500);
    pointer(row("Hour", "10"), "down", 150, 600, second);
    pointer(row("Hour", "10"), "move", 0, 700, second);
    pointer(row("Hour", "10"), "cancel", 0, 800, second);
    fireEvent(
      column("Hour"),
      new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 2 }),
    );
    expect(strip("Hour")?.style.transform).toBe("translateY(-36px)");
    pointer(column("Hour"), "move", 90 - 2 * ROW, 1000);
    pointer(column("Hour"), "up", 90 - 2 * ROW, 2000);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("10:00");
  });

  test("losing the capture of the pointer goes back", () => {
    open();
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 0, 100);
    fireEvent(
      column("Hour"),
      new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 1 }),
    );
    expect(strip("Hour")?.style.transform).toBe("translateY(0px)");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("a move with nothing pressed ends a drag whose release was missed", () => {
    open();
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 20, 100);
    pointer(column("Hour"), "move", 0, 200, { buttons: 0 });
    expect(strip("Hour")?.style.transform).toBe("translateY(0px)");
    expect(onChange).not.toHaveBeenCalled();
    press("Hour", "ArrowDown");
    expect(input().value).toBe("09:00");
  });

  describe("draws no more rows than at rest", () => {
    const rows = () => column("Hour").querySelectorAll(".uk-time__row").length;
    const pull = () => {
      pointer(column("Hour"), "down", 90, 0);
      pointer(column("Hour"), "move", 90 - 5 * ROW, 100);
    };

    test("after a drag cancelled under reduced motion", () => {
      document.documentElement.dataset.motion = "reduced";
      open();
      const rest = rows();
      pull();
      pointer(column("Hour"), "cancel", 0, 200);
      for (let step = 0; step < 5; step += 1) press("Hour", "ArrowUp");
      expect(rows()).toBe(rest);
    });

    test.each(["transitionend", "transitioncancel"])("after a glide, on %s", (kind) => {
      open();
      const rest = rows();
      drag("Hour", 2, 25);
      expect(rows()).toBeGreaterThan(rest);
      const target = strip("Hour");
      if (target) fireEvent(target, new Event(kind, { bubbles: true }));
      expect(rows()).toBe(rest);
    });
  });

  test("a value changed from outside during a drag keeps the rows under the pointer", () => {
    const { rerender } = render(<TimeField label="Send at" value="08:00" onChange={onChange} />);
    fireEvent.click(input());
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 90 - 3 * ROW, 500);
    expect(middle("Hour")).toBe("11");
    rerender(<TimeField label="Send at" value="09:00" onChange={onChange} />);
    expect(middle("Hour")).toBe("11");
    pointer(column("Hour"), "up", 90 - 3 * ROW, 2000);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("11:00");
  });

  test("a minimum that moves during a drag counts at the release", () => {
    const { rerender } = render(<TimeField label="Send at" value="15:00" onChange={onChange} />);
    fireEvent.click(input());
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 90 + 3 * ROW, 500);
    rerender(<TimeField label="Send at" value="15:00" min="13:05" onChange={onChange} />);
    pointer(column("Hour"), "up", 90 + 3 * ROW, 2000);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("13:05");
  });

  test("a drag cut short by the popover closing leaves nothing behind", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    open();
    pointer(column("Hour"), "down", 90, 0);
    pointer(column("Hour"), "move", 0, 100);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    pointer(document.body, "up", 0, 200);
    expect(onChange).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
