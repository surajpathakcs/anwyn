import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { itemsOf } from "./items";
import { segmentsOf } from "./lanes";
import { rowsOf, shownDay, turned, weekdaysOf } from "./range";
import { barsOf, fold } from "./spans";
import { dayOf, stampOf } from "./stamps";
import { firstStop, hourStops, monthStops, moveStop, stopAt, type Aim, type Stops } from "./stops";

const serial = (day: string): number => dayOf(stampOf(day));
const monday = serial("2026-12-21");
const every = { weekStart: 1, weekdays: weekdaysOf(undefined) };
const working = { weekStart: 1, weekdays: [1, 2, 3, 4, 5] };

describe("range", () => {
  it("shows a week from its first day, with or without weekends", () => {
    assert.deepEqual(rowsOf("week", serial("2026-12-24"), every), [[0, 1, 2, 3, 4, 5, 6].map((n) => monday + n)]);
    assert.equal(rowsOf("week", serial("2026-12-27"), working)[0].length, 5);
    assert.equal(rowsOf("week", serial("2026-12-27"), { ...every, weekStart: 0 })[0][0], serial("2026-12-27"));
  });
  it("shows whole weeks of a month, and none without a day of it", () => {
    assert.equal(rowsOf("month", serial("2026-12-24"), every).length, 5);
    assert.equal(rowsOf("month", serial("2026-02-10"), every)[0][0], serial("2026-01-26"));
    // August 2026 begins on a Saturday.
    assert.equal(rowsOf("month", serial("2026-08-10"), working)[0][0], serial("2026-08-03"));
  });
  it("turns by a page, over days left out", () => {
    assert.equal(turned("month", serial("2026-01-31"), 1, every), serial("2026-02-28"));
    assert.equal(turned("week", monday, -1, every), monday - 7);
    assert.equal(turned("day", serial("2026-12-25"), 1, working), serial("2026-12-28"));
    assert.equal(turned("day", serial("2026-12-28"), -1, working), serial("2026-12-25"));
    assert.equal(shownDay(serial("2026-12-26"), 1, working), serial("2026-12-28"));
    assert.deepEqual(weekdaysOf([9, 3, 1]), [1, 3]);
    assert.equal(weekdaysOf([]).length, 7);
  });
});

const items = itemsOf(
  [
    { id: "stay", title: "", start: "2026-12-21", end: "2026-12-24" },
    { id: "breakfast", title: "", start: "2026-12-22T08:00", end: "2026-12-22T09:30" },
    { id: "boiler", title: "", start: "2026-12-22T09:00", end: "2026-12-22T10:00" },
    { id: "ferry", title: "", start: "2026-12-24T09:15", end: "2026-12-24T09:45" },
  ],
  new Map(),
);
const days = [0, 1, 2, 3, 4, 5, 6].map((n) => monday + n);
const hours = (empties: boolean): Stops => {
  const { shown, hidden } = fold(
    barsOf(
      items.filter((i) => i.bar),
      days,
    ),
    7,
    4,
  );
  return hourStops(days, shown, hidden, segmentsOf(items, days, [8, 12], 25), [8, 12], empties);
};
const go = (stops: Stops, from: Aim, ...keys: string[]): Aim | null =>
  keys.reduce<Aim | null>((aim, key) => aim && moveStop(stops, aim, key, false), from);

describe("stops", () => {
  it("goes down a day through events and empty times", () => {
    const stops = hours(true);
    assert.deepEqual(
      stops.of[1].map((stop) => stop.key.replace(/:\d{6,}$/, (m) => `:${Number(m.slice(1)) - (monday + 1) * 1440}`)),
      ["e:stay", `a:${monday + 1}`, "e:breakfast", "e:boiler", "s:600", "s:630", "s:660", "s:690"],
    );
  });
  it("goes sideways to the same time, or what's on then", () => {
    const stops = hours(true);
    const at = (aim: Aim | null) => aim && [aim.day - monday, aim.key?.slice(0, 7), aim.at];
    assert.deepEqual(at(go(stops, { day: monday, key: `s:${monday * 1440 + 570}`, at: 570 }, "ArrowRight")), [
      1,
      "e:boile",
      540,
    ]);
    assert.deepEqual(at(go(stops, { day: monday + 1, key: "e:boiler", at: 540 }, "ArrowRight", "ArrowRight")), [
      3,
      "e:ferry",
      555,
    ]);
  });
  it("goes past the rest of a bar, and off the page", () => {
    const stops = hours(true);
    assert.equal(go(stops, { day: monday, key: "e:stay", at: -1 }, "ArrowRight")?.day, monday + 3);
    assert.deepEqual(go(stops, { day: monday + 6, key: "x", at: 540 }, "ArrowRight"), { day: monday + 7, at: 540 });
    assert.deepEqual(moveStop(stops, { day: monday + 6, key: "x", at: 540 }, "ArrowLeft", true), {
      day: monday + 7,
      at: 540,
    });
  });
  it("goes from all day to the morning, not to midnight", () => {
    const from: Aim = { day: monday + 2, key: `a:${monday + 2}`, at: -1 };
    assert.equal(moveStop(hours(true), from, "ArrowDown", false, 600)?.at, 600);
    assert.equal(moveStop(hours(true), from, "ArrowDown", false)?.at, 480);
  });
  it("skips days with nothing on them when nothing can be made", () => {
    const stops = hours(false);
    assert.equal(go(stops, { day: monday + 1, key: "e:boiler", at: 540 }, "ArrowRight", "ArrowRight")?.key, "e:ferry");
    assert.equal(go(stops, { day: monday + 1, key: "e:boiler", at: 540 }, "ArrowDown"), null);
  });
  it("lands first on something that's coming", () => {
    assert.equal(firstStop(hours(true), monday + 3, 480)?.key, "e:ferry");
    assert.equal(firstStop(hours(true), monday + 5, 480)?.key, "e:stay");
    const empty = hourStops(days, [], [], [], [8, 12], true);
    assert.equal(firstStop(empty, monday + 5, 480)?.key, `s:${(monday + 5) * 1440 + 480}`);
    assert.equal(firstStop(hourStops(days, [], [], [], [8, 12], false), monday, 480), null);
  });
  it("goes about a month", () => {
    const weeks = rowsOf("month", monday, every).map((row) => ({ days: row, ...fold(barsOf(items, row), 7, 2) }));
    const stops = monthStops(weeks);
    const tuesday: Aim = { day: monday + 1, key: `d:${monday + 1}`, at: 0 };
    assert.equal(go(stops, tuesday, "ArrowDown")?.key, `m:${monday + 1}`);
    assert.equal(go(stops, tuesday, "ArrowDown", "ArrowDown")?.key, `d:${monday + 8}`);
    assert.equal(go(stops, tuesday, "ArrowDown", "ArrowDown", "ArrowDown")?.day, monday + 15);
    assert.equal(go(stops, tuesday, "End")?.key, `d:${monday + 6}`);
    assert.equal(stopAt(stops, { day: monday + 60, at: 0 }), null);
  });
});
