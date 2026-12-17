import { describe, expect, test } from "vitest";
import { placeFloating, placePanel } from "./placement";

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

  test("takes a side of the other axis when neither the asked side nor its opposite fits", () => {
    const narrow = { width: 120, height: 300 };
    expect(placeFloating(anchor(45, 150), size, "left", narrow, 6, 8).placement).toBe("top");
    expect(placeFloating(anchor(45, 10), size, "right", narrow, 6, 8).placement).toBe("bottom");
    const tall = { width: 100, height: 500 };
    expect(placeFloating(anchor(450, 420), tall, "top", viewport, 6, 8).placement).toBe("right");
  });

  test("when nothing fits, keeps the side with more room and stays inside the window", () => {
    const huge = { width: 990, height: 790 };
    const placed = placeFloating(anchor(450, 420), huge, "top", viewport, 6, 8);
    expect(placed).toEqual({ placement: "top", left: 8, top: 8 });
  });

  test("shifts to stay 8 inside the window edge", () => {
    expect(place(anchor(0, 400), "top").left).toBe(8);
    expect(place(anchor(985, 400), "bottom").left).toBe(1000 - 8 - 100);
    expect(place(anchor(400, 0), "right").top).toBe(8);
    expect(place(anchor(400, 790), "left").top).toBe(800 - 8 - 24);
  });
});

describe("placePanel", () => {
  const panel = { width: 200, height: 300 };
  const at = (
    box: ReturnType<typeof anchor>,
    side: "top" | "bottom",
    align: "start" | "end" | "center",
  ) => placePanel(box, panel, side, align, viewport, 8, 8);

  test("opens below, from its top edge, at the anchor's centre", () => {
    expect(at(anchor(100, 100), "bottom", "start")).toEqual({
      side: "bottom",
      left: 100,
      top: 138,
      originX: 15,
      originY: 0,
    });
  });

  test("flips above when there is no room below, and grows from its bottom edge", () => {
    const placed = at(anchor(100, 700), "bottom", "start");
    expect(placed.side).toBe("top");
    expect(placed.top).toBe(392);
    expect(placed.originY).toBe(300);
  });

  test("flips below when there is no room above", () => {
    expect(at(anchor(500, 20), "top", "center").side).toBe("bottom");
  });

  test("with room on neither side it takes the one with more", () => {
    const short = { width: 1000, height: 400 };
    const placed = placePanel(anchor(100, 250), panel, "bottom", "start", short, 8, 8);
    expect(placed.side).toBe("top");
    expect(placed.top).toBe(8);
  });

  test("aligns to the other edge when the aligned one overflows the window", () => {
    const end = at(anchor(950, 100), "bottom", "start");
    expect(end.left).toBe(780);
    expect(end.originX).toBe(185);
    expect(at(anchor(20, 100), "bottom", "end").left).toBe(20);
  });

  test("shifts to stay inside the window and keeps the origin on the anchor", () => {
    const placed = placePanel(anchor(990, 100), panel, "bottom", "center", viewport, 8, 8);
    expect(placed.left).toBe(792);
    expect(placed.originX).toBe(200);
  });
});
