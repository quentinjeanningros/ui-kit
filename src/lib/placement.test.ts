import { describe, expect, test } from "vitest";
import { placeFloating } from "./placement";

const viewport = { width: 1000, height: 800 };
const size = { width: 100, height: 24 };
const anchor = (left: number, top: number) => ({ left, top, width: 30, height: 30 });
const place = (box: ReturnType<typeof anchor>, side: "top" | "bottom" | "left" | "right") =>
  placeFloating(box, size, side, viewport, 6, 8);

describe("placeFloating", () => {
  test("centres on the trigger, 6 away, on each side", () => {
    const box = anchor(450, 400);
    expect(place(box, "top")).toEqual({ placement: "top", left: 415, top: 370 });
    expect(place(box, "bottom")).toEqual({ placement: "bottom", left: 415, top: 436 });
    expect(place(box, "left")).toEqual({ placement: "left", left: 344, top: 403 });
    expect(place(box, "right")).toEqual({ placement: "right", left: 486, top: 403 });
  });

  test("flips to the opposite side when there is no room", () => {
    expect(place(anchor(450, 10), "top").placement).toBe("bottom");
    expect(place(anchor(450, 760), "bottom").placement).toBe("top");
    expect(place(anchor(20, 400), "left").placement).toBe("right");
    expect(place(anchor(960, 400), "right").placement).toBe("left");
  });

  test("keeps the asked side when neither fits but it has more room", () => {
    const tall = { width: 100, height: 500 };
    const placed = placeFloating(anchor(450, 420), tall, "top", viewport, 6, 8);
    expect(placed.placement).toBe("top");
  });

  test("shifts to stay 8 inside the window edge", () => {
    expect(place(anchor(0, 400), "top").left).toBe(8);
    expect(place(anchor(985, 400), "bottom").left).toBe(1000 - 8 - 100);
    expect(place(anchor(400, 0), "right").top).toBe(8);
    expect(place(anchor(400, 790), "left").top).toBe(800 - 8 - 24);
  });
});
