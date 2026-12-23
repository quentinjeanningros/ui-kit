import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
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
