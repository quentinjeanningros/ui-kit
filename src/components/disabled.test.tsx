import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, test } from "vitest";
import { ColorField } from "./ColorField";
import { NumberField } from "./NumberField";
import { SegmentedControl } from "./SegmentedControl";
import { SliderField } from "./SliderField";
import { Switch } from "./Switch";
import { TextAreaField } from "./TextAreaField";
import { TextField } from "./TextField";

const sheets = ["../styles/theme.css", "./Field.css", "./TextAreaField.css"];
const css = sheets.map((path) => readFileSync(new URL(path, import.meta.url), "utf8")).join("\n");
const noop = () => {};

beforeEach(() => {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return () => style.remove();
});

const opacity = (element: Element) => getComputedStyle(element).opacity || "1";

const cases: [string, ReactElement][] = [
  ["TextField", <TextField key="t" label="Name" value="a" disabled onChange={noop} />],
  [
    "NumberField",
    <NumberField key="n" label="Name" value={1} min={0} max={9} disabled onChange={noop} />,
  ],
  [
    "SliderField",
    <SliderField key="s" label="Name" value={1} min={0} max={9} disabled onChange={noop} />,
  ],
  ["ColorField", <ColorField key="c" label="Name" value="#808080" disabled onChange={noop} />],
  [
    "SegmentedControl",
    <SegmentedControl
      key="g"
      label="Name"
      value="a"
      options={[{ value: "a", label: "A" }]}
      disabled
      onChange={noop}
    />,
  ],
  ["Switch", <Switch key="w" label="Name" checked disabled onChange={noop} />],
  ["TextAreaField", <TextAreaField key="a" label="Name" value="a" disabled onChange={noop} />],
];

describe("disabled fields", () => {
  test.each(cases)("%s: the label stays readable, only the control dims", (_, field) => {
    const { container } = render(field);
    const host = container.querySelector(".uk-row, .uk-textarea");
    if (!host) throw new Error("no field");
    const label = screen.getByText("Name");
    expect(opacity(host)).toBe("1");
    expect(opacity(label)).toBe("1");
    const dimmed = [...host.children].filter((child) => child !== label);
    expect(dimmed.length).toBeGreaterThan(0);
    for (const child of dimmed) expect(opacity(child)).toBe("0.4");
  });
});
