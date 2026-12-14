import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DebugDock } from "./DebugDock";

const root = () => document.documentElement;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DebugDock", () => {
  test("reserves its side of the page while mounted", () => {
    const { unmount } = render(
      <DebugDock title="Debug">
        <p>fields</p>
      </DebugDock>,
    );
    expect(root().getAttribute("data-dock-right")).toBe("open");
    expect(screen.getByRole("complementary", { name: "Debug" })).toBeTruthy();
    unmount();
    expect(root().hasAttribute("data-dock-right")).toBe(false);
  });

  test("lets the page margin animate only after the first frames", async () => {
    const { unmount } = render(<DebugDock>fields</DebugDock>);
    expect(root().getAttribute("data-dock-right")).toBe("open");
    expect(root().hasAttribute("data-dock-right-motion")).toBe(false);
    await waitFor(() => expect(root().hasAttribute("data-dock-right-motion")).toBe(true));
    unmount();
    expect(root().hasAttribute("data-dock-right-motion")).toBe(false);
  });

  test("collapses to a rail that still reserves its width", () => {
    render(
      <DebugDock title="Debug" side="left">
        <p>fields</p>
      </DebugDock>,
    );
    const toggle = screen.getByRole("button", { name: "Collapse Debug" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(root().getAttribute("data-dock-left")).toBe("collapsed");
    expect(screen.getByText("fields").closest("[hidden]")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Expand Debug" }));
    expect(screen.getByText("fields").closest("[hidden]")).toBeNull();
  });

  test("starts collapsed on a narrow window unless the app says otherwise", () => {
    vi.stubGlobal("innerWidth", 375);
    const { unmount } = render(<DebugDock>fields</DebugDock>);
    expect(root().getAttribute("data-dock-right")).toBe("collapsed");
    unmount();
    const opened = render(<DebugDock defaultCollapsed={false}>fields</DebugDock>);
    expect(root().getAttribute("data-dock-right")).toBe("open");
    opened.unmount();
    render(<DebugDock collapsed={false}>fields</DebugDock>);
    expect(root().getAttribute("data-dock-right")).toBe("open");
  });

  test("starts open on a wide window", () => {
    vi.stubGlobal("innerWidth", 1280);
    render(<DebugDock>fields</DebugDock>);
    expect(root().getAttribute("data-dock-right")).toBe("open");
  });

  test("hydrates server markup on a narrow window, then collapses", () => {
    const html = renderToString(<DebugDock>fields</DebugDock>);
    vi.stubGlobal("innerWidth", 375);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(container, <DebugDock>fields</DebugDock>);
    });
    expect(errors).not.toHaveBeenCalled();
    expect(container.querySelector("[data-collapsed]")).not.toBeNull();
    act(() => root?.unmount());
    container.remove();
    errors.mockRestore();
  });
});
