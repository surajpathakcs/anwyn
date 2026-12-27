import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { monthGrid } from "../internal/days";
import { moveCell, moveDay } from "../internal/day-keys";
import { place } from "./place";
import { bandOf, canOpen, canSpan, NONE, pick, refusalOf, stretchOf, type Rules } from "./range";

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

  const free: Rules = { minNights: 1, maxNights: Infinity };

  it("asks for the first day, then the last, with no limit of its own", () => {
    assert.deepEqual(pick(NONE, day(3), free), range(3));
    for (const last of ["2027-01-04", "2027-01-23", "2027-02-17", "2029-06-01"]) {
      assert.deepEqual(pick(range(3), last, free), { from: day(3), to: last });
    }
    assert.deepEqual(pick(range(6), day(3), free), range(3));
    assert.equal(pick(range(3), day(3), free), null);
    assert.deepEqual(pick(range(3), day(3), { ...free, minNights: 0 }), range(3, 3));
  });

  it("starts again after a finished range, wherever the press is", () => {
    for (const date of [2, 3, 5, 6, 20]) assert.deepEqual(pick(range(3, 6), day(date), free), range(date));
  });

  it("keeps a last day that was typed on its own", () => {
    assert.deepEqual(pick({ from: "", to: day(9) }, day(4), free), range(4, 9));
    assert.deepEqual(pick({ from: "", to: day(9) }, day(12), free), range(12));
  });

  it("never offers a first day with no last day to go with it", () => {
    assert.equal(canOpen(day(9), rules), false);
    assert.equal(canOpen(day(8), rules), true);
    assert.equal(canOpen(day(31), { ...free, max: day(31) }), false);
  });

  it("says why whenever it refuses, and only then", () => {
    const bound = { ...rules, min: day(2), max: day(28) };
    const why = (from: typeof NONE, date: number) => refusalOf(from, day(date), bound);
    assert.deepEqual(why(NONE, 1), { why: "early", day: day(2) });
    assert.deepEqual(why(NONE, 29), { why: "late", day: day(28) });
    assert.deepEqual(why(NONE, 10), { why: "taken" });
    assert.deepEqual(why(NONE, 9), { why: "cramped", nights: 2 });
    assert.deepEqual(why(range(5), 5), { why: "same" });
    assert.deepEqual(why(range(5), 6), { why: "short", nights: 1 });
    assert.deepEqual(why(range(5), 11), { why: "blocked", day: day(10) });
    assert.deepEqual(why(range(12), 20), { why: "long", nights: 8 });
    for (const from of [NONE, range(5), range(12), range(12, 15)]) {
      for (let date = 1; date <= 31; date++) {
        assert.equal(why(from, date) === null, pick(from, day(date), bound) !== null, `${from.from} ${date}`);
      }
    }
  });

  it("draws a band to where you point", () => {
    assert.deepEqual(bandOf(range(3), day(6), rules), range(3, 6));
    assert.equal(bandOf(range(6), day(3), rules), null);
    assert.equal(bandOf(range(7), day(14), rules), null);
    assert.equal(bandOf(range(3), "", rules), null);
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
