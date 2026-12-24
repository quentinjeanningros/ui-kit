import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { SelectField, typeAheadMatch } from "./SelectField";

const blends = [
  { value: "normal", label: "Normal" },
  { value: "multiply", label: "Multiply" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "soft", label: "Soft light" },
  { value: "saturation", label: "Saturation" },
] as const;
type Blend = (typeof blends)[number]["value"];

function Blend({ onChange = vi.fn(), disabled = false }) {
  const [value, setValue] = useState<Blend>("multiply");
  return (
    <>
      <SelectField
        label="Blend"
        value={value}
        options={blends}
        disabled={disabled}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
      <p>Outside</p>
    </>
  );
}

const combo = () => screen.getByRole("combobox", { name: "Blend" });
const press = (key: string, init: object = {}) => fireEvent.keyDown(combo(), { key, ...init });
const activeOption = () => {
  const id = combo().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
};

describe("typeAheadMatch", () => {
  const labels = blends.map((blend) => blend.label);

  test("a repeated letter cycles through its options", () => {
    expect(typeAheadMatch(labels, "s", 0)).toBe(2);
    expect(typeAheadMatch(labels, "ss", 2)).toBe(4);
    expect(typeAheadMatch(labels, "sss", 5)).toBe(2);
  });

  test("a longer query matches from the current option", () => {
    expect(typeAheadMatch(labels, "sa", 2)).toBe(5);
    expect(typeAheadMatch(labels, "ov", 0)).toBe(3);
    expect(typeAheadMatch(labels, "zz", 0)).toBeUndefined();
  });
});

describe("SelectField", () => {
  test("passes aria-describedby to the combobox", () => {
    render(
      <SelectField
        label="Blend"
        aria-describedby="hint"
        value="normal"
        options={blends}
        onChange={() => {}}
      />,
    );
    expect(combo().getAttribute("aria-describedby")).toBe("hint");
  });

  test("shows the current value, closed", () => {
    render(<Blend />);
    expect(combo().textContent).toBe("Multiply");
    expect(combo().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("arrows and Alt+Down open it on the current option, marked selected", () => {
    render(<Blend />);
    press("ArrowDown", { altKey: true });
    expect(combo().getAttribute("aria-expanded")).toBe("true");
    expect(activeOption()).toBe("Multiply");
    const selected = screen.getByRole("option", { selected: true });
    expect(selected.textContent).toBe("Multiply");
    expect(selected.querySelector(".uk-select__check")).not.toBeNull();
  });

  test("arrows, Home and End move the highlight, Enter picks", () => {
    const onChange = vi.fn();
    render(<Blend onChange={onChange} />);
    press("ArrowUp");
    press("ArrowDown");
    expect(activeOption()).toBe("Screen");
    press("End");
    expect(activeOption()).toBe("Saturation");
    press("ArrowDown");
    expect(activeOption()).toBe("Saturation");
    press("Home");
    expect(activeOption()).toBe("Normal");
    press("Enter");
    expect(onChange).toHaveBeenCalledWith("normal");
    expect(combo().textContent).toBe("Normal");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("Space picks, and picking the current value calls nothing", () => {
    const onChange = vi.fn();
    render(<Blend onChange={onChange} />);
    press(" ");
    press(" ");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("typed letters jump to the matching option", () => {
    render(<Blend />);
    press("Enter");
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    press("o");
    expect(activeOption()).toBe("Overlay");
    press("s");
    expect(activeOption()).toBe("Overlay");
    now.mockReturnValue(2000);
    press("s");
    expect(activeOption()).toBe("Soft light");
    now.mockReturnValue(2100);
    press("a");
    expect(activeOption()).toBe("Saturation");
    now.mockRestore();
  });

  test("typing on the closed row opens it on the match", () => {
    render(<Blend />);
    press("s");
    expect(combo().getAttribute("aria-expanded")).toBe("true");
    expect(activeOption()).toBe("Screen");
  });

  test("Escape closes without picking and keeps focus on the row", () => {
    const onChange = vi.fn();
    render(<Blend onChange={onChange} />);
    combo().focus();
    press("Enter");
    press("ArrowDown");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(combo());
  });

  test("an outside press closes it and returns focus to the row", () => {
    render(<Blend />);
    fireEvent.click(combo());
    expect(screen.getByRole("listbox")).toBeTruthy();
    (document.activeElement as HTMLElement | null)?.blur();
    act(() => {
      fireEvent.pointerDown(screen.getByText("Outside"));
    });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(combo());
  });

  test("clicking an option picks it", () => {
    const onChange = vi.fn();
    render(<Blend onChange={onChange} />);
    fireEvent.click(combo());
    fireEvent.click(screen.getByRole("option", { name: "Overlay" }));
    expect(onChange).toHaveBeenCalledWith("overlay");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("disabled: not focusable and never opens", () => {
    render(<Blend disabled />);
    expect(combo().getAttribute("tabindex")).toBe("-1");
    fireEvent.click(combo());
    press("ArrowDown");
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
