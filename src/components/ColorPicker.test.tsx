import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { ColorField } from "./ColorField";
import { ColorPicker } from "./ColorPicker";

function Controlled() {
  const [value, setValue] = useState("#000000");
  return <ColorPicker value={value} onChange={setValue} swatches={["#2f6fe4", "#ffffff"]} />;
}

describe("ColorPicker", () => {
  test("commits a typed hex on Enter and reverts text that is not a color", () => {
    const onChange = vi.fn();
    render(<ColorPicker value="#ff0000" onChange={onChange} />);
    const hex = () => screen.getByRole("textbox", { name: "Hex color" }) as HTMLInputElement;
    fireEvent.change(hex(), { target: { value: "0f0" } });
    fireEvent.keyDown(hex(), { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith("#00ff00");
    fireEvent.change(hex(), { target: { value: "nope" } });
    fireEvent.blur(hex());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(hex().value).toBe("00ff00");
  });

  test("shows a typed short hex in full even when the color does not change", () => {
    render(<ColorPicker value="#ffffff" onChange={vi.fn()} />);
    const hex = screen.getByRole("textbox", { name: "Hex color" }) as HTMLInputElement;
    fireEvent.change(hex, { target: { value: "#FFF" } });
    fireEvent.keyDown(hex, { key: "Enter" });
    expect(hex.value).toBe("ffffff");
  });

  test("hue arrows turn the hue, wrapping at 360", () => {
    const onChange = vi.fn();
    render(<ColorPicker value="#ff0000" onChange={onChange} />);
    const hue = screen.getByRole("slider", { name: "Hue" });
    fireEvent.keyDown(hue, { key: "ArrowUp", shiftKey: true });
    expect(hue.getAttribute("aria-valuenow")).toBe("10");
    expect(hue.getAttribute("aria-valuetext")).toBe("10 degrees");
    fireEvent.keyDown(hue, { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(hue, { key: "ArrowDown" });
    expect(hue.getAttribute("aria-valuenow")).toBe("359");
  });

  test("a right press on the area or the hue bar picks nothing", () => {
    const onChange = vi.fn();
    render(<ColorPicker value="#ff0000" onChange={onChange} />);
    for (const name of ["Saturation and brightness", "Hue"]) {
      fireEvent.pointerDown(screen.getByRole("slider", { name }), {
        pointerId: 1,
        button: 2,
        clientX: 0,
        clientY: 0,
      });
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  test("a swatch picks its color and shows as pressed", () => {
    render(<Controlled />);
    const blue = screen.getByRole("button", { name: "#2F6FE4" });
    fireEvent.click(blue);
    expect(blue.getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("2f6fe4");
  });
});

describe("ColorField", () => {
  test("unfolds the picker on click and folds it on Escape", () => {
    render(<ColorField label="Fill" value="#ffcc00" onChange={vi.fn()} />);
    const row = screen.getByRole("button", { name: /Fill/ });
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("slider", { name: "Hue" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("slider", { name: "Hue" })).toBeNull();
  });

  test("Escape from inside the picker gives focus back to the row", () => {
    render(<ColorField label="Fill" value="#ffcc00" onChange={vi.fn()} />);
    const row = screen.getByRole("button", { name: /Fill/ });
    fireEvent.click(row);
    const hue = screen.getByRole("slider", { name: "Hue" });
    hue.focus();
    fireEvent.keyDown(hue, { key: "Escape" });
    expect(screen.queryByRole("slider", { name: "Hue" })).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  test("stays folded when disabled", () => {
    render(<ColorField label="Fill" value="#ffcc00" disabled onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Fill/ }));
    expect(screen.queryByRole("slider", { name: "Hue" })).toBeNull();
  });
});
