import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { NumberField } from "../components/NumberField";
import { SliderField } from "../components/SliderField";
import { scrubValue } from "./useNumberScrub";

function Slider({ initial = 50, step = 1, disabled = false, onChange = vi.fn() }) {
  const [value, setValue] = useState(initial);
  return (
    <SliderField
      label="Opacity"
      value={value}
      min={0}
      max={100}
      step={step}
      unit="%"
      disabled={disabled}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

const slider = () => screen.getByRole("slider", { name: "Opacity" });
const press = (key: string, init: object = {}) => fireEvent.keyDown(slider(), { key, ...init });

describe("scrubValue", () => {
  test("maps the span to the whole range", () => {
    expect(scrubValue(0, 100, 200, 0, 100, false)).toBe(50);
    expect(scrubValue(50, -50, 200, 0, 100, false)).toBe(25);
  });

  test("is ten times finer with Shift", () => {
    expect(scrubValue(0, 100, 200, 0, 100, true)).toBe(5);
  });

  test("clamps to the range", () => {
    expect(scrubValue(90, 400, 200, 0, 100, false)).toBe(100);
    expect(scrubValue(10, -400, 200, 0, 100, false)).toBe(0);
  });
});

describe("keyboard", () => {
  test("arrows nudge by one step, Shift by ten", () => {
    render(<Slider />);
    press("ArrowRight");
    expect(slider().getAttribute("aria-valuenow")).toBe("51");
    expect(slider().getAttribute("aria-valuetext")).toBe("51%");
    press("ArrowDown");
    press("ArrowLeft");
    expect(slider().getAttribute("aria-valuenow")).toBe("49");
    press("ArrowUp", { shiftKey: true });
    expect(slider().getAttribute("aria-valuenow")).toBe("59");
  });

  test("Page Up / Down move by ten steps, Home / End jump to the ends", () => {
    render(<Slider />);
    press("PageUp");
    expect(slider().getAttribute("aria-valuenow")).toBe("60");
    press("PageDown");
    press("PageDown");
    expect(slider().getAttribute("aria-valuenow")).toBe("40");
    press("End");
    expect(slider().getAttribute("aria-valuenow")).toBe("100");
    press("Home");
    expect(slider().getAttribute("aria-valuenow")).toBe("0");
  });

  test("stays within the range and on the step grid", () => {
    const onChange = vi.fn();
    render(<Slider initial={99.95} step={0.1} onChange={onChange} />);
    press("ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith(100);
    press("ArrowLeft");
    expect(onChange).toHaveBeenLastCalledWith(99.9);
    press("Home");
    press("ArrowLeft");
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  test("End reaches max even when max is off the step grid", () => {
    const onChange = vi.fn();
    render(<NumberField label="N" value={0} min={0} max={10} step={3} onChange={onChange} />);
    const field = screen.getByRole("slider", { name: "N" });
    fireEvent.keyDown(field, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith(10);
  });

  test("does nothing when disabled", () => {
    const onChange = vi.fn();
    render(<Slider disabled onChange={onChange} />);
    press("ArrowRight");
    press("Enter");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(slider().getAttribute("aria-disabled")).toBe("true");
  });
});

describe("pointer", () => {
  const drag = (target: HTMLElement, xs: number[], init: object = {}) => {
    const [first = 0, ...rest] = xs;
    fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: first });
    for (const x of rest)
      fireEvent.pointerMove(target, { pointerId: 1, buttons: 1, clientX: x, ...init });
    fireEvent.pointerUp(target, { pointerId: 1, clientX: xs.at(-1) });
  };

  test("dragging scrubs by perPixel; the first pixels only arm the drag", () => {
    const onChange = vi.fn();
    render(
      <NumberField label="X" value={0} min={-100} max={100} perPixel={1} onChange={onChange} />,
    );
    const field = screen.getByRole("slider", { name: "X" });
    fireEvent.pointerDown(field, { pointerId: 1, button: 0, clientX: 0 });
    fireEvent.pointerMove(field, { pointerId: 1, buttons: 1, clientX: 2 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerMove(field, { pointerId: 1, buttons: 1, clientX: 14 });
    fireEvent.pointerUp(field, { pointerId: 1, clientX: 14 });
    expect(onChange).toHaveBeenLastCalledWith(12);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  test("Shift makes the drag ten times finer", () => {
    const onChange = vi.fn();
    render(
      <NumberField label="X" value={0} min={-100} max={100} perPixel={1} onChange={onChange} />,
    );
    drag(screen.getByRole("slider", { name: "X" }), [0, 4, 54], { shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(5);
  });

  test("losing pointer capture ends the drag, so a later hover does not scrub", () => {
    const onChange = vi.fn();
    render(<Slider onChange={onChange} />);
    fireEvent.pointerDown(slider(), { pointerId: 1, button: 0, clientX: 0 });
    fireEvent.pointerMove(slider(), { pointerId: 1, buttons: 1, clientX: 10 });
    fireEvent.lostPointerCapture(slider(), { pointerId: 1 });
    onChange.mockClear();
    fireEvent.pointerMove(slider(), { pointerId: 1, buttons: 1, clientX: 40 });
    expect(onChange).not.toHaveBeenCalled();
    expect(slider().closest("[data-active]")).toBeNull();
  });

  test.each(["pointerCancel", "lostPointerCapture"] as const)(
    "a second finger neither takes nor ends the drag of the first, on %s",
    (kind) => {
      const onChange = vi.fn();
      render(
        <NumberField label="X" value={0} min={-100} max={100} perPixel={1} onChange={onChange} />,
      );
      const field = screen.getByRole("slider", { name: "X" });
      fireEvent.pointerDown(field, { pointerId: 1, button: 0, clientX: 0 });
      fireEvent.pointerMove(field, { pointerId: 1, buttons: 1, clientX: 10 });
      fireEvent.pointerDown(field, { pointerId: 2, button: 0, clientX: 80 });
      fireEvent.pointerMove(field, { pointerId: 2, buttons: 1, clientX: 90 });
      fireEvent[kind](field, { pointerId: 2 });
      expect(onChange).toHaveBeenCalledExactlyOnceWith(10);
      fireEvent.pointerMove(field, { pointerId: 1, buttons: 1, clientX: 30 });
      expect(onChange).toHaveBeenLastCalledWith(30);
    },
  );

  test("a move with nothing pressed ends a drag whose release was missed", () => {
    const onChange = vi.fn();
    render(<Slider onChange={onChange} />);
    fireEvent.pointerDown(slider(), { pointerId: 1, button: 0, buttons: 1, clientX: 0 });
    fireEvent.pointerMove(slider(), { pointerId: 1, buttons: 1, clientX: 10 });
    onChange.mockClear();
    fireEvent.pointerMove(slider(), { pointerId: 1, buttons: 0, clientX: 40 });
    expect(onChange).not.toHaveBeenCalled();
    expect(slider().closest("[data-active]")).toBeNull();
    fireEvent.pointerDown(slider(), { pointerId: 2, button: 0, buttons: 1, clientX: 0 });
    fireEvent.pointerMove(slider(), { pointerId: 2, buttons: 1, clientX: -10 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(0);
  });

  test("a press without a drag does not change the value", () => {
    const onChange = vi.fn();
    render(<Slider onChange={onChange} />);
    drag(slider(), [10, 11]);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("click to type", () => {
  const click = () => {
    fireEvent.pointerDown(slider(), { pointerId: 1, button: 0, clientX: 10 });
    fireEvent.pointerUp(slider(), { pointerId: 1, clientX: 10 });
    return screen.getByRole("textbox", { name: "Opacity" });
  };

  test("a click opens an input; Enter commits the typed value", () => {
    render(<Slider />);
    const input = click();
    expect((input as HTMLInputElement).value).toBe("50");
    fireEvent.change(input, { target: { value: "72" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(slider().getAttribute("aria-valuenow")).toBe("72");
    expect(document.activeElement).toBe(slider());
  });

  test("accepts a decimal comma, clamps and snaps", () => {
    const onChange = vi.fn();
    render(<Slider step={0.5} onChange={onChange} />);
    const input = click();
    fireEvent.change(input, { target: { value: "12,3" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith(12.5);
    const again = click();
    fireEvent.change(again, { target: { value: "500" } });
    fireEvent.blur(again);
    expect(onChange).toHaveBeenLastCalledWith(100);
  });

  test("Escape and text that is not a number leave the value", () => {
    const onChange = vi.fn();
    render(<Slider onChange={onChange} />);
    const input = click();
    fireEvent.change(input, { target: { value: "80" } });
    fireEvent.keyDown(input, { key: "Escape" });
    const again = click();
    fireEvent.change(again, { target: { value: "abc" } });
    fireEvent.keyDown(again, { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
    expect(slider().getAttribute("aria-valuenow")).toBe("50");
  });

  test("leaving the input commits without pulling focus back", () => {
    const onChange = vi.fn();
    render(
      <>
        <Slider onChange={onChange} />
        <button type="button">Next</button>
      </>,
    );
    const input = click();
    const refocused = vi.fn();
    slider().addEventListener("focus", refocused);
    fireEvent.change(input, { target: { value: "30" } });
    screen.getByRole("button", { name: "Next" }).focus();
    expect(onChange).toHaveBeenLastCalledWith(30);
    expect(refocused).not.toHaveBeenCalled();
  });

  test("the input sits beside the slider, not inside it", () => {
    render(<Slider />);
    expect(slider().getAttribute("aria-description")).toBe("Enter to type a value");
    const input = click();
    expect(slider().contains(input)).toBe(false);
    expect(slider().parentElement?.contains(input)).toBe(true);
  });

  test("asks for a keyboard with a minus sign only when the range goes below zero", () => {
    const { unmount } = render(<Slider />);
    expect(click().getAttribute("inputmode")).toBe("decimal");
    unmount();
    render(<NumberField label="X" value={0} min={-100} max={100} onChange={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole("slider", { name: "X" }), { key: "Enter" });
    expect(screen.getByRole("textbox", { name: "X" }).getAttribute("inputmode")).toBe("text");
  });

  test("Enter on the focused row opens the input", () => {
    render(<Slider />);
    press("Enter");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Opacity" }));
  });
});
