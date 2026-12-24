import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { Switch } from "./Switch";

const sheet = "./Switch.css";
const css = readFileSync(new URL(sheet, import.meta.url), "utf8");
const tokens = "../styles/theme.css";
const theme = readFileSync(new URL(tokens, import.meta.url), "utf8");

function Toggle({ label = "Hide image boxes", disabled = false, onChange = vi.fn() }) {
  const [checked, setChecked] = useState(false);
  return (
    <Switch
      label={label}
      checked={checked}
      disabled={disabled}
      onChange={(next) => {
        onChange(next);
        setChecked(next);
      }}
    />
  );
}

describe("Switch", () => {
  test("is a switch named by its label, with aria-checked", () => {
    render(<Switch label="Snap" checked onChange={() => {}} />);
    const toggle = screen.getByRole("switch", { name: "Snap" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(toggle.tagName).toBe("INPUT");
  });

  test("takes an aria-label when it stands alone", () => {
    const { container } = render(<Switch ariaLabel="Snap" checked={false} onChange={() => {}} />);
    const toggle = screen.getByRole("switch", { name: "Snap" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(container.querySelector(".uk-row")).toBeNull();
  });

  test("toggles on click and on a click on its label", () => {
    const onChange = vi.fn();
    render(<Toggle onChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "Hide image boxes" });
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByText("Hide image boxes"));
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  test("is a native checkbox, so Space toggles it and it takes focus", () => {
    render(<Toggle />);
    const toggle = screen.getByRole("switch");
    expect(toggle.getAttribute("type")).toBe("checkbox");
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
  });

  test("marks the track checked for the thumb to slide", () => {
    const { container } = render(<Toggle />);
    const track = container.querySelector(".uk-switch");
    expect(track?.hasAttribute("data-checked")).toBe(false);
    fireEvent.click(screen.getByRole("switch"));
    expect(track?.hasAttribute("data-checked")).toBe(true);
  });

  test("does nothing when disabled", () => {
    const onChange = vi.fn();
    const { container } = render(<Toggle disabled onChange={onChange} />);
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveProperty("disabled", true);
    fireEvent.click(toggle);
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector(".uk-row")?.getAttribute("aria-disabled")).toBe("true");
  });

  test("passes aria-describedby to the focusable input, with a label or alone", () => {
    const { rerender } = render(
      <Switch label="Snap" aria-describedby="hint" checked={false} onChange={() => {}} />,
    );
    expect(screen.getByRole("switch").getAttribute("aria-describedby")).toBe("hint");
    rerender(
      <Switch ariaLabel="Snap" aria-describedby="hint" checked={false} onChange={() => {}} />,
    );
    expect(screen.getByRole("switch").getAttribute("aria-describedby")).toBe("hint");
  });

  test("the light off thumb is the subtle gray, and dark keeps the muted one", () => {
    const [dark = "", light = ""] = theme.split(':root[data-theme="light"] {');
    expect(dark).toContain("--color-switch-thumb: var(--color-text-muted);");
    expect(light).toContain("--color-switch-thumb: var(--color-text-subtle);");
    expect(light).toContain("--color-text-subtle: #646464;");
  });

  test("the thumb lets clicks through to the native input", () => {
    const rule = css.slice(css.indexOf(".uk-switch__thumb {"));
    expect(rule.slice(0, rule.indexOf("}"))).toContain("pointer-events: none");
  });
});
