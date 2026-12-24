import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { itemOf, itemsOf } from "./items";
import { DAY, dayOf, minuteOf, stampOf, weekdayOfSerial, writeStamp } from "./stamps";

const event = (start: string, end: string, id = "a") => ({ id, title: id, start, end });

describe("stamps", () => {
  it("reads and writes wall-clock times", () => {
    assert.equal(stampOf("1970-01-02T00:01"), DAY + 1);
    assert.equal(stampOf("1970-01-02"), DAY);
    assert.equal(stampOf("1970-01-01T24:00"), DAY);
    assert.equal(stampOf("1970-01-01T09:30:59.123"), 570);
    for (const text of ["2026-03-29T02:30", "2024-02-29T23:59", "1969-12-31T00:00"])
      assert.equal(writeStamp(stampOf(text), false), text);
    assert.equal(writeStamp(stampOf("2026-12-24"), true), "2026-12-24");
  });

  it("gives every day 1440 minutes, the one the clocks change too", () => {
    assert.equal(stampOf("2026-03-30") - stampOf("2026-03-29"), DAY);
  });

  it("doesn't read what isn't a time on a wall", () => {
    for (const text of [
      "",
      "today",
      "2026-02-30",
      "2026-12-24T9:30",
      "2026-12-24T09:30Z",
      "2026-12-24T09:60",
      "2026-12-24T24:01",
      "2026-12-24T09:30+01:00",
    ])
      assert.ok(Number.isNaN(stampOf(text)), text);
  });

  it("knows days before 1970", () => {
    assert.equal(dayOf(-1), -1);
    assert.equal(minuteOf(-1), DAY - 1);
    assert.equal(weekdayOfSerial(-1), 3);
  });
});

describe("items", () => {
  it("doesn't touch the day after when it ends at midnight", () => {
    const item = itemOf(event("2026-12-24T22:00", "2026-12-25T00:00"));
    assert.equal(item?.first, item?.last);
    const over = itemOf(event("2026-12-24T22:00", "2026-12-25T00:01"));
    assert.equal(over && over.last - over.first, 1);
  });

  it("counts an all-day end as not included, and gives it a day at least", () => {
    const three = itemOf(event("2026-12-24", "2026-12-27"));
    assert.equal(three && three.last - three.first, 2);
    const none = itemOf(event("2026-12-24", "2026-12-24"));
    assert.equal(none && none.end - none.start, DAY);
  });

  it("makes a bar of whatever lasts a day or more", () => {
    assert.equal(itemOf(event("2026-12-24T15:00", "2026-12-25T14:59"))?.bar, false);
    assert.equal(itemOf(event("2026-12-24T15:00", "2026-12-25T15:00"))?.bar, true);
  });

  it("sorts by start and then length, leaves out what can't be read, and uses a draft", () => {
    const events = [
      event("2026-12-24T10:00", "2026-12-24T11:00", "late"),
      event("2026-12-24T09:00", "2026-12-24T09:30", "short"),
      event("2026-12-24T09:00", "2026-12-24T10:30", "long"),
      event("nonsense", "2026-12-24T10:30", "bad"),
    ];
    assert.deepEqual(
      itemsOf(events, new Map()).map((item) => item.id),
      ["long", "short", "late"],
    );
    const draft = { start: stampOf("2026-12-24T08:00"), end: stampOf("2026-12-24T09:00") };
    assert.equal(itemsOf(events, new Map([["late", draft]]))[0].id, "late");
  });
});
