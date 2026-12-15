import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Button, IconButton } from "./Button";
import { ColorPicker } from "./ColorPicker";
import { DebugDock } from "./DebugDock";
import { Menu, MenuItem } from "./Menu";
import { NumberField } from "./NumberField";
import { Popover } from "./Popover";
import { Toolbar } from "./Toolbar";
import { TOOLTIP_DELAY, TOOLTIP_GRACE, Tooltip } from "./Tooltip";

const noop = () => {};
const tooltip = () => screen.queryByRole("tooltip");
const button = (name: string) => screen.getByRole("button", { name });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const hover = (element: Element, pointerType = "mouse") =>
  fireEvent.pointerEnter(element, { pointerType });
const leave = (element: Element) => fireEvent.pointerLeave(element, { pointerType: "mouse" });
const tabTo = (element: HTMLElement) => {
  fireEvent.keyDown(document.body, { key: "Tab" });
  act(() => element.focus());
};

function Tools() {
  return (
    <Toolbar label="Tools">
      <IconButton label="Select" shortcut="V" icon="S" />
      <IconButton label="Hand" shortcut="H" icon="H" />
    </Toolbar>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Tooltip timing", () => {
  test("shows 400 ms after hover, not before, and hides on leave", () => {
    render(<Tools />);
    hover(button("Select"));
    wait(TOOLTIP_DELAY - 1);
    expect(tooltip()).toBeNull();
    wait(1);
    expect(tooltip()?.textContent).toBe("SelectV");
    leave(button("Select"));
    expect(tooltip()?.dataset.state).toBe("closed");
    wait(80);
    expect(tooltip()).toBeNull();
  });

  test("leaving before the wait cancels it", () => {
    render(<Tools />);
    hover(button("Select"));
    wait(200);
    leave(button("Select"));
    wait(TOOLTIP_DELAY);
    expect(tooltip()).toBeNull();
  });

  test("a neighbour within the grace window shows at once, without the entrance", () => {
    render(<Tools />);
    hover(button("Select"));
    wait(TOOLTIP_DELAY);
    expect(tooltip()?.hasAttribute("data-instant")).toBe(false);
    leave(button("Select"));
    wait(TOOLTIP_GRACE - 50);
    hover(button("Hand"));
    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(tooltip()?.textContent).toBe("HandH");
    expect(tooltip()?.hasAttribute("data-instant")).toBe(true);
  });

  test("after the grace window the wait is back", () => {
    render(<Tools />);
    hover(button("Select"));
    wait(TOOLTIP_DELAY);
    leave(button("Select"));
    wait(TOOLTIP_GRACE);
    hover(button("Hand"));
    expect(tooltip()).toBeNull();
    wait(TOOLTIP_DELAY);
    expect(tooltip()?.textContent).toBe("HandH");
  });

  test("renders nothing while hidden, one shared layer when shown", () => {
    render(<Tools />);
    expect(document.querySelectorAll(".uk-tooltip")).toHaveLength(0);
    hover(button("Select"));
    wait(TOOLTIP_DELAY);
    expect(document.querySelectorAll(".uk-tooltip-layer")).toHaveLength(1);
    expect(tooltip()?.parentElement?.className).toBe("uk-tooltip-layer");
  });
});

describe("Tooltip input", () => {
  test("keyboard focus shows it at once; mouse focus does not", () => {
    render(<Tools />);
    fireEvent.pointerDown(document.body);
    act(() => button("Select").focus());
    expect(tooltip()).toBeNull();
    act(() => button("Select").blur());
    tabTo(button("Select"));
    expect(tooltip()?.textContent).toBe("SelectV");
    act(() => button("Select").blur());
    wait(80);
    expect(tooltip()).toBeNull();
  });

  test("never shows for touch", () => {
    render(<Tools />);
    hover(button("Select"), "touch");
    wait(TOOLTIP_DELAY * 2);
    expect(tooltip()).toBeNull();
  });

  test("pointer down hides it and it stays hidden until the pointer leaves", () => {
    render(<Tools />);
    hover(button("Select"));
    wait(TOOLTIP_DELAY);
    fireEvent.pointerDown(button("Select"));
    wait(80);
    expect(tooltip()).toBeNull();
    act(() => button("Select").focus());
    expect(tooltip()).toBeNull();
  });

  test("links the trigger with aria-describedby while shown", () => {
    render(<Tools />);
    expect(button("Select").hasAttribute("aria-describedby")).toBe(false);
    tabTo(button("Select"));
    const tip = tooltip();
    expect(tip?.id).toBeTruthy();
    expect(button("Select").getAttribute("aria-describedby")).toBe(tip?.id);
  });

  test("Escape hides the tooltip without closing the popover around it", () => {
    render(
      <Popover title="Board" trigger={(props) => <Button {...props}>Open</Button>}>
        <Button title="Make a copy" shortcut="Ctrl D">
          Duplicate
        </Button>
      </Popover>,
    );
    fireEvent.click(button("Open"));
    act(() => button("Duplicate").blur());
    tabTo(button("Duplicate"));
    expect(tooltip()?.textContent).toBe("Make a copyCtrl D");
    fireEvent.keyDown(button("Duplicate"), { key: "Escape" });
    wait(80);
    expect(tooltip()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Board" })).toBeTruthy();
    fireEvent.keyDown(button("Duplicate"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("under reduced motion it neither fades in nor out", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    render(<Tools />);
    hover(button("Select"));
    wait(TOOLTIP_DELAY);
    expect(tooltip()?.hasAttribute("data-instant")).toBe(true);
    leave(button("Select"));
    expect(tooltip()).toBeNull();
  });

  test("the wrapper keeps the child's own ref and describedby", () => {
    const ref = { current: null as HTMLButtonElement | null };
    render(
      <>
        <Tooltip label="Rename">
          <button ref={ref} type="button" aria-describedby="hint">
            Name
          </button>
        </Tooltip>
        <p id="hint">hint</p>
      </>,
    );
    expect(ref.current).toBe(button("Name"));
    tabTo(button("Name"));
    expect(button("Name").getAttribute("aria-describedby")).toBe(`hint ${tooltip()?.id}`);
  });
});

describe("Kit controls", () => {
  test("no kit control sets a native title", () => {
    render(
      <>
        <Button title="Save the board">Save</Button>
        <IconButton label="Hand" icon="H" />
        <IconButton label="Zoom" title="Zoom level" icon="%" />
        <ColorPicker value="#808080" onChange={noop} />
        <NumberField label="W" ariaLabel="Width" value={1} min={0} max={9} onChange={noop} />
        <Popover kind="menu" trigger={(props) => <IconButton {...props} label="Menu" icon="≡" />}>
          <Menu label="Board">
            <MenuItem onSelect={noop}>New</MenuItem>
          </Menu>
        </Popover>
        <DebugDock>
          <p>body</p>
        </DebugDock>
      </>,
    );
    expect(document.querySelectorAll("[title]")).toHaveLength(0);
  });

  test("Button's title, IconButton's label, swatches and abbreviated fields feed the tooltip", () => {
    render(
      <>
        <Button title="Save the board">Save</Button>
        <IconButton label="Zoom" title="Zoom level" icon="%" />
        <ColorPicker value="#808080" swatches={["#ff0000"]} onChange={noop} />
        <NumberField label="W" ariaLabel="Width" value={1} min={0} max={9} onChange={noop} />
        <NumberField label="Layers" value={1} min={0} max={9} onChange={noop} />
      </>,
    );
    const shows = (element: HTMLElement) => {
      tabTo(element);
      const text = tooltip()?.textContent ?? null;
      act(() => element.blur());
      wait(TOOLTIP_GRACE + 80);
      return text;
    };
    expect(shows(button("Save"))).toBe("Save the board");
    expect(shows(button("Zoom"))).toBe("Zoom level");
    expect(shows(button("#FF0000"))).toBe("#FF0000");
    expect(shows(screen.getByRole("slider", { name: "Width" }))).toBe("Width");
    expect(shows(screen.getByRole("slider", { name: "Layers" }))).toBeNull();
  });
});
