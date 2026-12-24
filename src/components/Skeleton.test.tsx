import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SKELETON_DELAY, SKELETON_FADE, SKELETON_MIN } from "../hooks/useSkeletonPhase";
import {
  Skeleton,
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonGate,
  type SkeletonGateProps,
  SkeletonLine,
} from "./Skeleton";

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const skeleton = () => document.querySelector<HTMLElement>(".uk-skeleton");
const state = () => skeleton()?.dataset.state;
const content = () => screen.queryByText("Content");
const gate = () => document.querySelector(".uk-skeleton-gate");
const sweeps = () => skeleton()?.hasAttribute("data-sweep");

let seen: (isIntersecting: boolean) => void;
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
    seen = (isIntersecting) => act(() => callback([{ isIntersecting }]));
  }
  observe() {}
  disconnect = disconnect;
}

function setPage(visibility: DocumentVisibilityState) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visibility);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function gateWith(props: Partial<SkeletonGateProps>) {
  return (
    <SkeletonGate loading skeleton={<SkeletonLine />} {...props}>
      Content
    </SkeletonGate>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  disconnect.mockClear();
  delete document.documentElement.dataset.motion;
});

describe("SkeletonGate timing", () => {
  test("a fast load never shows the skeleton, and its content comes without a fade", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY - 1);
    expect(state()).toBe("waiting");
    expect(content()).toBeNull();
    rerender(gateWith({ loading: false }));
    expect(skeleton()).toBeNull();
    expect(content()?.hasAttribute("data-entering")).toBe(false);
    wait(1000);
    expect(skeleton()).toBeNull();
  });

  test("content that is there from the start shows at once", () => {
    render(gateWith({ loading: false }));
    expect(skeleton()).toBeNull();
    expect(content()).not.toBeNull();
  });

  test("a slow load shows the skeleton after the delay", () => {
    render(gateWith({}));
    wait(SKELETON_DELAY);
    expect(state()).toBe("shown");
    wait(10_000);
    expect(state()).toBe("shown");
  });

  test("once shown, the skeleton stays its minimum, then fades to the content", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    wait(50);
    rerender(gateWith({ loading: false }));
    wait(SKELETON_MIN - 50 - 1);
    expect(state()).toBe("shown");
    expect(content()).toBeNull();
    wait(1);
    expect(state()).toBe("leaving");
    expect(content()?.hasAttribute("data-entering")).toBe(true);
    wait(SKELETON_FADE - 1);
    expect(state()).toBe("leaving");
    const element = content();
    wait(1);
    expect(skeleton()).toBeNull();
    expect(content()).toBe(element);
    expect(element?.hasAttribute("data-entering")).toBe(false);
  });

  test("past its minimum, the skeleton leaves as soon as the content comes", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    wait(SKELETON_MIN + 1000);
    rerender(gateWith({ loading: false }));
    wait(0);
    expect(state()).toBe("leaving");
  });

  test("a new load during the fade waits for its own delay", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    wait(SKELETON_MIN);
    rerender(gateWith({ loading: false }));
    wait(SKELETON_FADE / 2);
    rerender(gateWith({ loading: true }));
    expect(state()).toBe("waiting");
    expect(content()).toBeNull();
    wait(SKELETON_DELAY);
    expect(state()).toBe("shown");
  });

  test("under reduced motion the content replaces the skeleton without a fade", () => {
    document.documentElement.dataset.motion = "reduced";
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    wait(SKELETON_MIN);
    rerender(gateWith({ loading: false }));
    wait(0);
    expect(skeleton()).toBeNull();
    expect(content()?.hasAttribute("data-entering")).toBe(false);
  });
});

describe("SkeletonGate failure", () => {
  test("the error replaces the skeleton, even if still marked loading", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    wait(SKELETON_MIN);
    rerender(gateWith({ error: "It failed" }));
    wait(0);
    expect(state()).toBe("leaving");
    wait(SKELETON_FADE);
    expect(screen.getByText("It failed")).toBeTruthy();
    expect(skeleton()).toBeNull();
    expect(content()).toBeNull();
    expect(gate()?.getAttribute("aria-busy")).toBe("false");
  });

  test("trying again starts over", () => {
    const { rerender } = render(gateWith({ loading: false, error: "It failed" }));
    rerender(gateWith({ error: false }));
    expect(screen.queryByText("It failed")).toBeNull();
    wait(SKELETON_DELAY);
    expect(state()).toBe("shown");
  });
});

describe("Skeleton accessibility", () => {
  test("the gate is busy until its content is there", () => {
    const { rerender } = render(gateWith({}));
    expect(gate()?.getAttribute("aria-busy")).toBe("true");
    wait(SKELETON_DELAY);
    rerender(gateWith({ loading: false }));
    expect(gate()?.getAttribute("aria-busy")).toBe("true");
    wait(SKELETON_MIN);
    expect(gate()?.getAttribute("aria-busy")).toBe("false");
  });

  test("the skeleton and each of its parts are hidden from screen readers", () => {
    render(
      <Skeleton>
        <SkeletonLine />
        <SkeletonAvatar />
        <SkeletonBlock />
      </Skeleton>,
    );
    expect(skeleton()?.getAttribute("aria-hidden")).toBe("true");
    const parts = [...(skeleton()?.children ?? [])];
    expect(parts.map((part) => part.getAttribute("aria-hidden"))).toEqual(["true", "true", "true"]);
  });
});

describe("Skeleton sweep", () => {
  test("runs only on screen and in a visible page", () => {
    const { unmount } = render(<Skeleton />);
    expect(sweeps()).toBe(false);
    seen(true);
    expect(sweeps()).toBe(true);
    seen(false);
    expect(sweeps()).toBe(false);
    seen(true);
    setPage("hidden");
    expect(sweeps()).toBe(false);
    setPage("visible");
    expect(sweeps()).toBe(true);
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  test("does not run while the skeleton waits to show", () => {
    render(gateWith({}));
    seen(true);
    expect(sweeps()).toBe(false);
    wait(SKELETON_DELAY);
    expect(sweeps()).toBe(true);
  });

  test("a part's band joins the page's clock when it starts", () => {
    class FakeCSSAnimation {
      startTime = 1234;
      constructor(readonly animationName: string) {}
    }
    vi.stubGlobal("CSSAnimation", FakeCSSAnimation);
    render(
      <Skeleton>
        <SkeletonLine data-testid="line" />
      </Skeleton>,
    );
    const line = screen.getByTestId("line");
    const band = new FakeCSSAnimation("uk-skeleton-sweep");
    const other = new FakeCSSAnimation("app-pulse");
    Object.assign(line, { getAnimations: () => [band, other] });
    fireEvent.animationStart(line, { animationName: "uk-skeleton-sweep" });
    expect([band.startTime, other.startTime]).toEqual([0, 1234]);
  });
});

describe("Skeleton parts", () => {
  test("a block keeps the shape of its picture, and is 16:9 without a height", () => {
    render(
      <>
        <SkeletonBlock data-testid="picture" width={240} height={320} />
        <SkeletonBlock data-testid="unknown" />
      </>,
    );
    const picture = screen.getByTestId("picture").style;
    expect([picture.width, picture.aspectRatio]).toEqual(["240px", "240 / 320"]);
    const unknown = screen.getByTestId("unknown").style;
    expect([unknown.width, unknown.aspectRatio]).toEqual(["100%", "16 / 9"]);
  });
});
