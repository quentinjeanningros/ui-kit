import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, test } from "vitest";
import { ColorPicker } from "./ColorPicker";
import { NumberField } from "./NumberField";
import { ScrubNumber } from "./ScrubNumber";
import { SliderField } from "./SliderField";
import { TextAreaField } from "./TextAreaField";
import { TextField } from "./TextField";

const sheets = [
  "./Field.css",
  "./ScrubNumber.css",
  "./TextAreaField.css",
  "./ColorPicker.css",
  "../styles/base.css",
  "../styles/page.css",
];
const css = sheets.map((path) => readFileSync(new URL(path, import.meta.url), "utf8")).join("\n");
const noop = () => {};

beforeEach(() => {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return () => style.remove();
});

function typeInto(name: string) {
  const slider = screen.getByRole("slider", { name });
  slider.focus();
  fireEvent.keyDown(slider, { key: "Enter" });
}

function expectNoRing(input: HTMLElement) {
  expect(document.activeElement).toBe(input);
  const style = getComputedStyle(input);
  expect(style.outlineStyle).toBe("none");
  expect(style.boxShadow || "none").toBe("none");
}

const typingCases: [string, ReactElement][] = [
  [
    "NumberField",
    <NumberField key="n" label="X" value={-451} min={-999} max={999} onChange={noop} />,
  ],
  ["SliderField", <SliderField key="s" label="X" value={50} min={0} max={100} onChange={noop} />],
  ["ScrubNumber", <ScrubNumber key="c" label="X" value={50} min={0} max={100} onChange={noop} />],
];

describe("focus inside fields", () => {
  test.each(typingCases)("%s: while typing the input draws no ring of its own", (_, field) => {
    render(field);
    typeInto("X");
    const input = screen.getByRole("textbox", { name: "X" });
    expectNoRing(input);
    const host = input.closest(".uk-row, .uk-scrub");
    if (!host) throw new Error("no row");
    expect(getComputedStyle(host).boxShadow).toContain("inset");
  });

  test("TextField: the input draws no ring of its own", () => {
    render(<TextField label="Name" value="" onChange={noop} />);
    const input = screen.getByRole("textbox", { name: "Name" });
    input.focus();
    expectNoRing(input);
  });

  test("TextAreaField: the textarea draws no ring of its own", () => {
    render(<TextAreaField label="Notes" value="" onChange={noop} />);
    const input = screen.getByRole("textbox", { name: "Notes" });
    input.focus();
    expectNoRing(input);
  });

  test("ColorPicker: the hex input draws no ring of its own", () => {
    render(<ColorPicker value="#808080" onChange={noop} />);
    const input = screen.getByRole("textbox");
    input.focus();
    expectNoRing(input);
  });
});
