import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { itemsOf } from "./items";
import { barsOf, fold } from "./spans";
import { dayOf, stampOf } from "./stamps";

const monday = dayOf(stampOf("2026-12-21"));
const week = [0, 1, 2, 3, 4, 5, 6].map((n) => monday + n);
const items = (...events: [id: string, start: string, end: string][]) =>
  itemsOf(
    events.map(([id, start, end]) => ({ id, title: id, start, end })),
    new Map(),
  );

describe("bars", () => {
  it("runs one across three weeks, open at both ends in the middle one", () => {
    const [bar] = barsOf(items(["long", "2026-12-16", "2027-01-05"]), week);
    assert.deepEqual([bar.from, bar.to, bar.opens, bar.closes], [0, 6, false, false]);
    const [first] = barsOf(items(["long", "2026-12-23", "2027-01-05"]), week);
    assert.deepEqual([first.from, first.to, first.opens, first.closes], [2, 6, true, false]);
  });
  it("puts bars above times, and reuses a row that's free", () => {
    const bars = barsOf(
      items(
        ["early", "2026-12-22T08:00", "2026-12-22T09:00"],
        ["a", "2026-12-21", "2026-12-24"],
        ["b", "2026-12-24", "2026-12-26"],
        ["c", "2026-12-22", "2026-12-23"],
      ),
      week,
    );
    assert.deepEqual(
      bars.map((b) => [b.item.id, b.from, b.to, b.row]),
      [
        ["a", 0, 2, 0],
        ["c", 1, 1, 1],
        ["b", 3, 4, 0],
        ["early", 1, 1, 2],
      ],
    );
  });
  it("keeps a night on the day it begins", () => {
    const night = items(["night", "2026-12-27T22:00", "2026-12-28T06:00"]);
    assert.deepEqual(
      barsOf(night, week).map((b) => [b.from, b.to]),
      [[6, 6]],
    );
    assert.deepEqual(
      barsOf(
        night,
        week.map((day) => day + 7),
      ),
      [],
    );
  });
  it("closes over days that aren't shown", () => {
    const working = week.slice(0, 5);
    const bars = barsOf(items(["over", "2026-12-25", "2026-12-28"], ["weekend", "2026-12-26", "2026-12-28"]), working);
    assert.deepEqual(
      bars.map((b) => [b.item.id, b.from, b.to, b.closes]),
      [["over", 4, 4, false]],
    );
  });
});

describe("fold", () => {
  const five = barsOf(
    items(
      ...["a", "b", "c", "d", "e"].map((id): [string, string, string] => [id, "2026-12-22T08:00", "2026-12-22T09:00"]),
    ),
    week,
  );
  it("keeps the last row for how many more", () => {
    const { shown, hidden } = fold(five, 7, 4);
    assert.deepEqual(
      shown.map((b) => b.item.id),
      ["a", "b", "c"],
    );
    assert.deepEqual(hidden, [0, 2, 0, 0, 0, 0, 0]);
  });
  it("shows all of them when they just fit", () => {
    assert.deepEqual(fold(five, 7, 5).hidden, [0, 0, 0, 0, 0, 0, 0]);
  });
  it("counts a hidden bar on each of its days", () => {
    const bars = barsOf(
      items(...["a", "b", "c"].map((id): [string, string, string] => [id, "2026-12-22", "2026-12-24"])),
      week,
    );
    assert.deepEqual(fold(bars, 7, 2).hidden, [0, 2, 2, 0, 0, 0, 0]);
  });
});
