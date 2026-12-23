import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addDays,
  addMonths,
  addToMonth,
  clampDay,
  dayOfSerial,
  daysBetween,
  daysInMonth,
  isDay,
  makeDay,
  monthGrid,
  serialOf,
  startOfWeek,
  weekdayOf,
} from "./days";

describe("days", () => {
  it("knows which days exist", () => {
    assert.equal(makeDay(2028, 2, 29), "2028-02-29");
    assert.equal(makeDay(2027, 2, 29), "");
    assert.equal(makeDay(2100, 2, 29), "");
    assert.equal(makeDay(2000, 2, 29), "2000-02-29");
    assert.equal(makeDay(2027, 4, 31), "");
    assert.equal(makeDay(2027, 13, 1), "");
    assert.equal(isDay("2026-12-23"), true);
    for (const bad of ["", "2026-1-3", "2026-02-30", "26-12-23", "2026-12-23T00:00"]) assert.equal(isDay(bad), false);
    assert.equal(daysInMonth(2028, 2), 29);
  });

  it("counts the way the calendar does, over years and leap days", () => {
    assert.equal(serialOf("1970-01-01"), 0);
    assert.equal(serialOf("2000-03-01"), 11017);
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2027-01-01", -1), "2026-12-31");
    assert.equal(addDays("2028-02-28", 1), "2028-02-29");
    assert.equal(addDays("2027-02-28", 1), "2027-03-01");
    assert.equal(daysBetween("2027-01-01", "2028-01-01"), 365);
    assert.equal(daysBetween("2028-01-01", "2029-01-01"), 366);
    assert.equal(daysBetween("2027-01-03", "2027-01-01"), -2);
    // Every day for four centuries agrees with the platform, in UTC.
    for (let serial = -40000; serial < 110000; serial += 1) {
      const day = dayOfSerial(serial);
      assert.equal(day, new Date(serial * 86_400_000).toISOString().slice(0, 10));
      assert.equal(serialOf(day), serial);
    }
  });

  it("finds weekdays and the start of a week", () => {
    assert.equal(weekdayOf("2026-12-23"), 3);
    assert.equal(weekdayOf("1969-12-28"), 0);
    assert.equal(startOfWeek("2027-01-01", 1), "2026-12-28");
    assert.equal(startOfWeek("2027-01-03", 0), "2027-01-03");
  });

  it("moves by months, stopping at the end of a short one", () => {
    assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
    assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
    assert.equal(addMonths("2028-02-29", 12), "2029-02-28");
    assert.equal(addMonths("2027-01-15", -1), "2026-12-15");
    assert.equal(addToMonth("2026-12", 1), "2027-01");
    assert.equal(addToMonth("2027-01", -25), "2024-12");
    assert.equal(clampDay("2027-01-01", "2027-01-05"), "2027-01-05");
    assert.equal(clampDay("2027-02-01", undefined, "2027-01-31"), "2027-01-31");
  });

  it("lays a month in weeks: four, five or six of them", () => {
    assert.equal(monthGrid("2027-02", 1).length, 4);
    assert.equal(monthGrid("2026-12", 1).length, 5);
    assert.equal(monthGrid("2027-08", 1).length, 6);
    const [first] = monthGrid("2026-12", 1);
    assert.deepEqual(first.slice(0, 2), ["", "2026-12-01"]);
    assert.equal(monthGrid("2026-12", 0)[0][2], "2026-12-01");
    assert.equal(monthGrid("2026-12", 1).flat().filter(Boolean).length, 31);
  });
});
