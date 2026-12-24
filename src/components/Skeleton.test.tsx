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
      {props.children ?? "Content"}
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

  test.each(["", false, null, undefined])("%j is no error", (error) => {
    render(gateWith({ error }));
    expect(gate()?.getAttribute("aria-busy")).toBe("true");
    wait(SKELETON_DELAY);
    expect(state()).toBe("shown");
  });

  test("trying again starts over", () => {
    const { rerender } = render(gateWith({ loading: false, error: "It failed" }));
    rerender(gateWith({ error: false }));
    expect(screen.queryByText("It failed")).toBeNull();
    wait(SKELETON_DELAY);
    expect(state()).toBe("shown");
  });
});

describe("SkeletonGate races", () => {
  test("a load that ends right at the delay shows no skeleton", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY - 1);
    rerender(gateWith({ loading: false }));
    wait(1);
    expect(skeleton()).toBeNull();
    expect(content()).not.toBeNull();
  });

  test("each new load starts the delay again", () => {
    const { rerender } = render(gateWith({}));
    for (let flip = 0; flip < 5; flip++) {
      wait(SKELETON_DELAY - 1);
      rerender(gateWith({ loading: false }));
      rerender(gateWith({ loading: true }));
      expect(state()).toBe("waiting");
    }
    wait(SKELETON_DELAY);
    expect(state()).toBe("shown");
  });

  test("a load that starts again during the minimum keeps the skeleton", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    rerender(gateWith({ loading: false }));
    wait(SKELETON_MIN - 1);
    rerender(gateWith({ loading: true }));
    wait(1000);
    expect(state()).toBe("shown");
    rerender(gateWith({ loading: false }));
    wait(0);
    expect(state()).toBe("leaving");
  });

  test("children that change during the fade show at once", () => {
    const { rerender } = render(gateWith({}));
    wait(SKELETON_DELAY);
    wait(SKELETON_MIN);
    rerender(gateWith({ loading: false }));
    wait(0);
    rerender(gateWith({ loading: false, children: "Newer" }));
    expect(state()).toBe("leaving");
    expect(screen.getByText("Newer")).toBeTruthy();
  });

  test("no timer outlives the gate, in any phase", () => {
    const steps = [() => {}, () => wait(SKELETON_DELAY), () => wait(SKELETON_MIN)];
    for (let last = 0; last < steps.length; last++) {
      const { rerender, unmount } = render(gateWith({}));
      for (const step of steps.slice(0, last + 1)) step();
      if (last > 0) rerender(gateWith({ loading: false }));
      if (last === 2) wait(0);
      expect(vi.getTimerCount()).toBeGreaterThan(0);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    }
  });
});

describe("Skeleton accessibility", () => {
  test("nothing in the skeleton can take the focus", () => {
    render(<Skeleton />);
    expect(skeleton()?.hasAttribute("inert")).toBe(true);
  });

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

  test("runs where the browser cannot tell what is on screen", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Skeleton />);
    expect(sweeps()).toBe(true);
    setPage("hidden");
    expect(sweeps()).toBe(false);
  });

  test("does not run while the skeleton waits to show", () => {
    render(gateWith({}));
    seen(true);
    expect(sweeps()).toBe(false);
    wait(SKELETON_DELAY);
    expect(sweeps()).toBe(true);
  });

  test("the first band to start puts the whole region on the page's clock, once", () => {
    class FakeCSSAnimation {
      setStart = vi.fn();
      constructor(readonly animationName: string) {}
      get startTime() {
        return this.setStart.mock.lastCall?.[0] ?? 1234;
      }
      set startTime(time: number) {
        this.setStart(time);
      }
    }
    vi.stubGlobal("CSSAnimation", FakeCSSAnimation);
    const onAnimationStart = vi.fn();
    render(
      <Skeleton onAnimationStart={onAnimationStart}>
        <SkeletonLine data-testid="first" />
        <SkeletonLine data-testid="second" />
      </Skeleton>,
    );
    const [first, second] = [screen.getByTestId("first"), screen.getByTestId("second")];
    const bands = [first, second].map(() => new FakeCSSAnimation("uk-skeleton-sweep"));
    const other = new FakeCSSAnimation("app-pulse");
    Object.assign(first, { getAnimations: () => [bands[0]] });
    Object.assign(second, { getAnimations: () => [bands[1]] });
    Object.assign(skeleton() ?? {}, { getAnimations: () => [...bands, other] });
    fireEvent.animationStart(first, { animationName: "uk-skeleton-sweep" });
    fireEvent.animationStart(second, { animationName: "uk-skeleton-sweep" });
    expect(bands.map((band) => band.setStart.mock.calls)).toEqual([[[0]], [[0]]]);
    expect(other.setStart).not.toHaveBeenCalled();
    expect(onAnimationStart).toHaveBeenCalledTimes(2);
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
