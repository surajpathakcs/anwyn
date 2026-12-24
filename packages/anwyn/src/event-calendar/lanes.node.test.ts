import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { itemsOf } from "./items";
import { hoursFor, lanesOf, segmentsOf } from "./lanes";
import { dayOf, stampOf } from "./stamps";

const span = (start: number, end: number) => ({ start, end });
const lanes = (...spans: [number, number][]) =>
  lanesOf(spans.map((s) => span(...s))).map(({ lane, wide, lanes: all }) => [lane, wide, all]);

describe("lanes", () => {
  it("gives the whole width to ones that only touch", () => {
    assert.deepEqual(lanes([0, 60], [60, 120]), [
      [0, 1, 1],
      [0, 1, 1],
    ]);
  });
  it("shares it between ones that overlap", () => {
    assert.deepEqual(lanes([0, 60], [30, 90]), [
      [0, 1, 2],
      [1, 1, 2],
    ]);
  });
  it("uses a lane again once it's free, and spreads over free ones", () => {
    // A long one, two after each other beside it.
    assert.deepEqual(lanes([0, 120], [0, 60], [60, 120]), [
      [0, 1, 2],
      [1, 1, 2],
      [1, 1, 2],
    ]);
    // Three at once, then one that only meets the first.
    assert.deepEqual(lanes([0, 200], [0, 50], [0, 50], [60, 100]), [
      [0, 1, 3],
      [1, 1, 3],
      [2, 1, 3],
      [1, 2, 3],
    ]);
  });
  it("never lays two over each other, however many", () => {
    const spans = Array.from({ length: 200 }, (_, i) => span(i * 7, i * 7 + 15 + ((i * 37) % 90)));
    const out = lanesOf(spans);
    for (let a = 0; a < spans.length; a++) {
      assert.ok(out[a].lane + out[a].wide <= out[a].lanes);
      for (let b = a + 1; b < spans.length; b++) {
        if (spans[a].end <= spans[b].start || spans[b].end <= spans[a].start) continue;
        assert.equal(out[a].lanes, out[b].lanes);
        assert.ok(out[a].lane + out[a].wide <= out[b].lane || out[b].lane + out[b].wide <= out[a].lane);
      }
    }
  });
});

describe("segments", () => {
  const items = itemsOf(
    [
      { id: "night", title: "", start: "2026-12-24T22:00", end: "2026-12-25T06:00" },
      { id: "brief", title: "", start: "2026-12-24T09:00", end: "2026-12-24T09:10" },
      { id: "next", title: "", start: "2026-12-24T09:10", end: "2026-12-24T10:00" },
      { id: "last", title: "", start: "2026-12-24T23:55", end: "2026-12-25T00:00" },
      { id: "days", title: "", start: "2026-12-24", end: "2026-12-26" },
    ],
    new Map(),
  );
  const day = dayOf(stampOf("2026-12-24"));

  it("cuts a night in two, the first part leading", () => {
    const night = segmentsOf(items, [day, day + 1], [0, 24], 25).filter((s) => s.item.id === "night");
    assert.deepEqual(
      night.map((s) => [s.column, s.from, s.to, s.leads, s.opens, s.closes]),
      [
        [0, 1320, 1440, true, true, false],
        [1, 0, 360, false, false, true],
      ],
    );
  });
  it("draws ten minutes long enough to read, and makes room beside it", () => {
    const out = segmentsOf(items, [day], [0, 24], 25);
    const brief = out.find((s) => s.item.id === "brief");
    assert.deepEqual([brief?.from, brief?.to, brief?.lanes], [540, 565, 2]);
    const last = out.find((s) => s.item.id === "last");
    assert.deepEqual([last?.from, last?.to], [1415, 1440]);
  });
  it("leaves bars out, and cuts at the hours shown", () => {
    const out = segmentsOf(items, [day + 1], [5, 20], 25);
    assert.deepEqual(
      out.map((s) => [s.item.id, s.from, s.to, s.leads]),
      [["night", 300, 360, true]],
    );
  });
  it("widens the hours for what begins outside them, not for what ends there", () => {
    assert.deepEqual(hoursFor(items, [day], [10, 18]), [9, 24]);
    assert.deepEqual(hoursFor(items, [day + 1], [10, 18]), [10, 18]);
    assert.deepEqual(hoursFor([], [day], [20, 3]), [20, 21]);
  });
});
