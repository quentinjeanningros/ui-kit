import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { DebugDock } from "./DebugDock";

const root = () => document.documentElement;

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
});
