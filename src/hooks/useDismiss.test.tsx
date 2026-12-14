import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, test, vi } from "vitest";
import { useDismiss } from "./useDismiss";

function Box({ active = true, onDismiss }: { active?: boolean; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, onDismiss, active);
  return (
    <>
      <div ref={ref}>
        <button type="button">inside</button>
      </div>
      <button type="button">outside</button>
    </>
  );
}

describe("useDismiss", () => {
  test("dismisses on a press outside, not inside", () => {
    const onDismiss = vi.fn();
    render(<Box onDismiss={onDismiss} />);
    fireEvent.pointerDown(screen.getByText("inside"));
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByText("outside"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test("dismisses on Escape only", () => {
    const onDismiss = vi.fn();
    render(<Box onDismiss={onDismiss} />);
    fireEvent.keyDown(document, { key: "Enter" });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test("does nothing while inactive", () => {
    const onDismiss = vi.fn();
    render(<Box active={false} onDismiss={onDismiss} />);
    fireEvent.pointerDown(screen.getByText("outside"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
