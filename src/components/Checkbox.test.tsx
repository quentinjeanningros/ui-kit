import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { Checkbox, type CheckboxProps } from "./Checkbox";

const sheet = "./Checkbox.css";
const css = readFileSync(new URL(sheet, import.meta.url), "utf8");
const noop = () => {};

function Toggle({ disabled = false, mixed = false, onChange = vi.fn() }) {
  const [checked, setChecked] = useState(false);
  const [indeterminate, setIndeterminate] = useState(mixed);
  return (
    <Checkbox
      label="Mark as read"
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      onChange={(next) => {
        onChange(next);
        setChecked(next);
        setIndeterminate(false);
      }}
    />
  );
}

const state = (box: HTMLElement) => ({
  aria: box.getAttribute("aria-checked"),
  checked: (box as HTMLInputElement).checked,
  indeterminate: (box as HTMLInputElement).indeterminate,
});

describe("Checkbox", () => {
  test.each<[string, Partial<CheckboxProps>, string, boolean, boolean]>([
    ["off", { checked: false }, "false", false, false],
    ["on", { checked: true }, "true", true, false],
    ["partly on", { checked: false, indeterminate: true }, "mixed", false, true],
    ["partly on over checked", { checked: true, indeterminate: true }, "mixed", false, true],
  ])("%s", (_, props, aria, checked, indeterminate) => {
    render(<Checkbox label="Inbox" checked={false} {...props} onChange={noop} />);
    const box = screen.getByRole("checkbox", { name: "Inbox" });
    expect(state(box)).toEqual({ aria, checked, indeterminate });
  });

  test("toggles on a click on the box and anywhere on the row", () => {
    const onChange = vi.fn();
    render(<Toggle onChange={onChange} />);
    const box = screen.getByRole("checkbox");
    fireEvent.click(box);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(box.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByText("Mark as read"));
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(box.getAttribute("aria-checked")).toBe("false");
  });

  test.each(["Star", "Gmail only"])("a click on the row's %s calls onChange once", (text) => {
    const onChange = vi.fn();
    render(<Checkbox label="Star" description="Gmail only" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByText(text));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  test("a click on a partly on box turns it on", () => {
    const onChange = vi.fn();
    render(<Toggle mixed onChange={onChange} />);
    const box = screen.getByRole("checkbox");
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(state(box)).toEqual({ aria: "true", checked: true, indeterminate: false });
  });

  test("stays partly on when the app does not change it", () => {
    const onChange = vi.fn();
    render(<Checkbox label="Inbox" checked indeterminate onChange={onChange} />);
    const box = screen.getByRole("checkbox");
    fireEvent.click(box);
    fireEvent.click(box);
    expect(onChange.mock.calls).toEqual([[true], [true]]);
    expect(state(box)).toEqual({ aria: "mixed", checked: false, indeterminate: true });
  });

  test("is a native checkbox, so Space toggles it and it takes focus", () => {
    render(<Toggle />);
    const box = screen.getByRole("checkbox");
    expect(box.tagName).toBe("INPUT");
    expect(box.getAttribute("type")).toBe("checkbox");
    box.focus();
    expect(document.activeElement).toBe(box);
  });

  test("the description describes the box and is not part of its name", () => {
    render(<Checkbox label="Star" description="Gmail only" checked={false} onChange={noop} />);
    const box = screen.getByRole("checkbox", { name: "Star" });
    const described = box.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)?.textContent).toBe("Gmail only");
  });

  test("takes an aria-label when it stands alone", () => {
    const { container } = render(<Checkbox ariaLabel="Select" checked={false} onChange={noop} />);
    expect(screen.getByRole("checkbox", { name: "Select" })).toBeDefined();
    expect(container.querySelector("label")).toBeNull();
  });

  test("needs a label or an aria-label", () => {
    // @ts-expect-error a checkbox without a name
    render(<Checkbox checked={false} onChange={noop} />);
    expect(screen.getByRole("checkbox", { name: "" })).toBeDefined();
  });

  test("does nothing and is not focusable when disabled", () => {
    const onChange = vi.fn();
    const { container } = render(<Toggle disabled onChange={onChange} />);
    const box = screen.getByRole("checkbox");
    expect(box).toHaveProperty("disabled", true);
    fireEvent.click(box);
    fireEvent.click(screen.getByText("Mark as read"));
    expect(onChange).not.toHaveBeenCalled();
    box.focus();
    expect(document.activeElement).not.toBe(box);
    expect(container.querySelector("label")?.getAttribute("aria-disabled")).toBe("true");
  });

  test("draws the focus ring for keyboard focus only", () => {
    expect(css).toContain(".uk-checkbox:has(:focus-visible)");
    expect(css).not.toMatch(/:focus-within|:has\(:focus\)/);
  });

  test("the box and its mark do not move under reduced motion", () => {
    expect(css).toMatch(
      /\.uk-checkbox,\s*\.uk-checkbox__tick,\s*\.uk-checkbox__dash \{\s*@variant reduced \{\s*transition: none;/,
    );
  });

  test("a long word wraps instead of leaving the row", () => {
    expect(css).toMatch(/\.uk-checkbox-row__text \{[^}]*overflow-wrap: anywhere;/);
  });

  test("draws its box in the system's colours when colours are forced", () => {
    const forced = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forced).toContain("forced-color-adjust: none");
    expect(forced).toContain("--color-text-subtle: ButtonText");
    expect(forced).toContain("--color-accent: Highlight;");
    expect(forced).toContain("--color-on-accent: HighlightText");
  });

  test("the mark lets clicks through to the native input", () => {
    const rule = css.slice(css.indexOf(".uk-checkbox__mark {"));
    expect(rule.slice(0, rule.indexOf("}"))).toContain("pointer-events: none");
  });
});
