import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { monthGrid } from "../internal/days";
import { moveCell, moveDay } from "../internal/day-keys";
import { place } from "./place";
import { bandOf, canPress, canSpan, NONE, pick, stretchOf, type Rules } from "./range";

const taken = new Set(["2027-01-10", "2027-01-11"]);
const rules: Rules = { isUnavailable: (day) => taken.has(day), minNights: 2, maxNights: 7 };
const day = (date: number): string => `2027-01-${String(date).padStart(2, "0")}`;
const range = (from: number, to?: number) => ({ from: day(from), to: to ? day(to) : "" });

describe("choosing a range", () => {
  it("counts nights, and lets a stay end when the next guest arrives", () => {
    assert.equal(canSpan(day(7), day(10), rules), true);
    assert.equal(canSpan(day(7), day(12), rules), false);
    assert.equal(canSpan(day(12), day(13), rules), false);
    assert.equal(canSpan(day(12), day(20), rules), false);
    assert.equal(canSpan(day(12), day(19), rules), true);
  });

  it("asks for the first day, then the last", () => {
    assert.deepEqual(pick(NONE, day(3), rules, "from"), range(3));
    assert.deepEqual(pick(range(3), day(6), rules, "to"), range(3, 6));
    assert.deepEqual(pick(range(7), day(10), rules, "to"), range(7, 10));
    assert.deepEqual(pick(range(6), day(3), rules, "to"), range(3));
  });

  it("moves one end alone, and drops the last day only when the two no longer fit", () => {
    assert.deepEqual(pick(range(3, 6), day(2), rules, "from"), range(2, 6));
    assert.deepEqual(pick(range(3, 6), day(20), rules, "from"), range(20));
    assert.deepEqual(pick(range(3, 6), day(8), rules, "to"), range(3, 8));
  });

  it("never moves the first day when the last can't be had", () => {
    for (const date of [3, 4, 14]) {
      const half = range(3);
      assert.equal(pick(half, day(date), { ...rules, maxNights: 20 }, "to"), half);
    }
    assert.equal(canPress(range(7), day(14), rules, "to"), false);
    assert.equal(canPress(range(7), day(10), rules, "to"), true);
    assert.equal(canPress(range(7), day(7), rules, "to"), true);
    assert.equal(canPress(NONE, day(10), rules, "from"), false);
    assert.equal(canPress(null, day(9), rules, "from"), true);
    assert.deepEqual(pick(range(3), day(3), { ...rules, minNights: 0 }, "to"), range(3, 3));
  });

  it("draws a band to where you point", () => {
    assert.deepEqual(bandOf(range(3), day(6), rules), range(3, 6));
    assert.equal(bandOf(range(6), day(3), rules), null);
    assert.equal(bandOf(range(7), day(14), rules), null);
    assert.deepEqual(bandOf(range(3, 6), day(20), rules), range(3, 6));
  });

  it("cuts the band into weeks, round only at its ends", () => {
    const [first, second, third] = monthGrid("2027-01", 1);
    const band = range(2, 6);
    assert.deepEqual(stretchOf(first, band), { start: 5, end: 6, opens: true, closes: false });
    assert.deepEqual(stretchOf(second, band), { start: 0, end: 2, opens: false, closes: true });
    assert.equal(stretchOf(third, band).end, -1);
    assert.equal(stretchOf(third, null).end, -1);
  });
});

describe("keys", () => {
  const way = { shift: false, weekStart: 1, rtl: false };
  it("walks days, weeks, months and years", () => {
    assert.equal(moveDay("ArrowLeft", "2027-01-01", way), "2026-12-31");
    assert.equal(moveDay("ArrowLeft", "2027-01-01", { ...way, rtl: true }), "2027-01-02");
    assert.equal(moveDay("ArrowDown", "2027-01-31", way), "2027-02-07");
    assert.equal(moveDay("Home", "2027-01-01", way), "2026-12-28");
    assert.equal(moveDay("End", "2027-01-01", way), "2027-01-03");
    assert.equal(moveDay("PageDown", "2027-01-31", way), "2027-02-28");
    assert.equal(moveDay("PageUp", "2027-01-31", { ...way, shift: true }), "2026-01-31");
    assert.equal(moveDay("ArrowLeft", "2027-01-05", { ...way, min: "2027-01-05" }), "2027-01-05");
    assert.equal(moveDay("a", "2027-01-05", way), null);
    assert.equal(moveCell("ArrowDown", false), 3);
    assert.equal(moveCell("ArrowRight", true), -1);
  });
});

describe("place", () => {
  const view = { width: 800, height: 600 };
  const size = { width: 300, height: 360 };
  it("goes under its field, over it when there's more room, and stays on screen", () => {
    const field = { top: 100, bottom: 156, left: 40, right: 360 };
    assert.deepEqual(place({ view, size, field, rtl: false }), { left: 40, top: 164, above: false });
    assert.equal(place({ view, size, field, rtl: true }).left, 60);
    const low = { top: 500, bottom: 556, left: 700, right: 790 };
    assert.deepEqual(place({ view, size, field: low, rtl: false }), { left: 492, top: 132, above: true });
  });
});
