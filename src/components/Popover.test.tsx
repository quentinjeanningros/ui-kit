import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { Button } from "./Button";
import { Menu, MenuItem } from "./Menu";
import { Popover } from "./Popover";

function BoardMenu({ onNew = vi.fn(), onOpen = vi.fn() }) {
  return (
    <>
      <Popover kind="menu" title="Board" trigger={(props) => <Button {...props}>Menu</Button>}>
        <Menu label="Board">
          <MenuItem current onSelect={onNew}>
            New board
          </MenuItem>
          <MenuItem onSelect={onOpen} hint="⌘O">
            Open…
          </MenuItem>
          <MenuItem disabled onSelect={vi.fn()}>
            Save
          </MenuItem>
        </Menu>
      </Popover>
      <p>elsewhere</p>
    </>
  );
}

const trigger = () => screen.getByRole("button", { name: "Menu" });
const item = (name: RegExp) => screen.getByRole("menuitem", { name });

describe("Popover with a Menu", () => {
  test("opens on click, announces the menu and focuses the first item", () => {
    render(<BoardMenu />);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-haspopup")).toBe("menu");
    fireEvent.click(trigger());
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("menu", { name: "Board" })).toBeTruthy();
    expect(document.activeElement).toBe(item(/New board/));
  });

  test("the current item is marked by a check, not by colour alone", () => {
    render(<BoardMenu />);
    fireEvent.click(trigger());
    expect(item(/New board/).getAttribute("aria-current")).toBe("true");
    expect(item(/New board/).querySelector(".uk-menu__check")).not.toBeNull();
    expect(item(/Open/).querySelector(".uk-menu__check")).toBeNull();
  });

  test("arrow keys move between enabled items and wrap", () => {
    render(<BoardMenu />);
    fireEvent.click(trigger());
    const menu = screen.getByRole("menu");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(item(/Open/));
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(item(/New board/));
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(item(/Open/));
    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(item(/New board/));
  });

  test("picking an item runs it, closes and gives focus back to the trigger", () => {
    const onOpen = vi.fn();
    render(<BoardMenu onOpen={onOpen} />);
    fireEvent.click(trigger());
    fireEvent.click(item(/Open/));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  test("closes on Escape and on a press outside", () => {
    render(<BoardMenu />);
    fireEvent.click(trigger());
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger());

    fireEvent.click(trigger());
    fireEvent.pointerDown(screen.getByText("elsewhere"));
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

function Nested() {
  return (
    <Popover title="Layer" trigger={(props) => <Button {...props}>Outer</Button>}>
      <Popover kind="menu" trigger={(props) => <Button {...props}>Blend</Button>}>
        <Menu label="Blend">
          <MenuItem onSelect={vi.fn()}>Multiply</MenuItem>
        </Menu>
      </Popover>
    </Popover>
  );
}

describe("nested popovers", () => {
  test("Escape closes the inner popover first, then the outer, returning focus each time", () => {
    render(<Nested />);
    fireEvent.click(screen.getByRole("button", { name: "Outer" }));
    const inner = screen.getByRole("button", { name: "Blend" });
    fireEvent.click(inner);
    expect(document.activeElement).toBe(item(/Multiply/));

    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Layer" })).toBeTruthy();
    expect(document.activeElement).toBe(inner);

    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Outer" }));
  });

  test("a press inside the outer panel closes only the inner popover", () => {
    render(<Nested />);
    fireEvent.click(screen.getByRole("button", { name: "Outer" }));
    fireEvent.click(screen.getByRole("button", { name: "Blend" }));
    fireEvent.pointerDown(screen.getByText("Layer"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Layer" })).toBeTruthy();
  });

  test("a drag that starts inside and ends outside keeps it open", () => {
    render(<BoardMenu />);
    fireEvent.click(trigger());
    fireEvent.pointerDown(item(/Open/));
    fireEvent.pointerUp(screen.getByText("elsewhere"));
    fireEvent.click(screen.getByText("elsewhere"));
    expect(screen.getByRole("menu")).toBeTruthy();
  });
});

describe("Popover placement", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockLayout(anchorTop: number) {
    const rect = (top: number): DOMRect =>
      ({ left: 100, top, width: 80, height: 30, right: 180, bottom: top + 30 }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rect(anchorTop));
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 1000,
    });
    Object.defineProperty(document.documentElement, "clientHeight", {
      configurable: true,
      value: 800,
    });
  }

  test("opens below and grows from its top edge when there is room", () => {
    mockLayout(100);
    render(<BoardMenu />);
    fireEvent.click(trigger());
    const panel = screen.getByRole("menu", { name: "Board" }).parentElement as HTMLElement;
    expect(panel.getAttribute("data-side")).toBe("bottom");
    expect(panel.style.transformOrigin).toBe("40px 0px");
  });

  test("flips above and grows from its bottom edge when there is no room below", () => {
    mockLayout(700);
    render(<BoardMenu />);
    fireEvent.click(trigger());
    const panel = screen.getByRole("menu", { name: "Board" }).parentElement as HTMLElement;
    expect(panel.getAttribute("data-side")).toBe("top");
    expect(panel.style.transformOrigin).toBe("40px 300px");
  });

  test("re-places at once, before paint, when the panel grows after opening, with no replay of the animation", () => {
    let notify: () => void = () => {};
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          notify = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    mockLayout(400);
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get");
    height.mockReturnValue(113);
    render(<BoardMenu />);
    fireEvent.click(trigger());
    const panel = screen.getByRole("menu", { name: "Board" }).parentElement as HTMLElement;
    expect(panel.getAttribute("data-side")).toBe("bottom");
    expect(panel.style.top).toBe("38px");
    height.mockReturnValue(500);
    notify();
    expect(panel.getAttribute("data-side")).toBe("top");
    expect(panel.style.top).toBe("-392px");
    expect(screen.getByRole("menu", { name: "Board" }).parentElement).toBe(panel);
    vi.unstubAllGlobals();
  });
});
