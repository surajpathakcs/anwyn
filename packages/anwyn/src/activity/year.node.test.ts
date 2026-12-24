import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countsOf, laterEnd, monthNames, monthStarts, rangeOf, shadeOf, stepsOf, weeksOf, windowStart } from "./year";
import { summarise } from "./runs";

const year = (y: number) => ({ from: `${y}-01-01`, to: `${y}-12-31` });
const counts = (...days: [string, number][]) => countsOf(days.map(([date, count]) => ({ date, count })));

describe("the year's grid", () => {
  it("adds up days and drops what is not one", () => {
    const read = counts(["2026-01-02", 2], ["2026-01-02", 3], ["2026-02-30", 9], ["2026-01-03", -4]);
    assert.deepEqual(
      [...read],
      [
        ["2026-01-02", 5],
        ["2026-01-03", 0],
      ],
    );
  });

  it("shows the year up to the last day", () => {
    assert.deepEqual(rangeOf(counts(["2026-12-31", 1]), undefined, undefined), year(2026));
    assert.deepEqual(rangeOf(counts(), undefined, "2028-02-29"), { from: "2027-03-01", to: "2028-02-29" });
    assert.deepEqual(rangeOf(counts(), "2028-01-01"), { from: "2028-01-01", to: "2028-12-31" });
    assert.equal(rangeOf(counts()), null);
  });

  it("makes weeks from either start, over a leap year", () => {
    for (const weekStart of [0, 1]) {
      const weeks = weeksOf(year(2028), weekStart);
      assert.equal(weeks.flat().filter(Boolean).length, 366);
      assert.ok(weeks.every((week) => week.length === 7));
    }
    // 1 January 2026 was a Thursday.
    assert.equal(weeksOf(year(2026), 1)[0].indexOf("2026-01-01"), 3);
    assert.equal(weeksOf(year(2026), 0)[0].indexOf("2026-01-01"), 4);
  });

  it("keeps month names apart and inside", () => {
    for (let y = 2024; y <= 2032; y++) {
      for (const weekStart of [0, 1]) {
        for (const month of ["01", "03", "09"]) {
          const weeks = weeksOf({ from: `${y}-${month}-20`, to: `${y + 1}-${month}-19` }, weekStart);
          const named = monthNames(monthStarts(weeks), weeks.length);
          assert.ok(named.length >= 11);
          named.forEach((start, i) => {
            assert.ok(start.column <= weeks.length - 2);
            if (i) assert.ok(start.column - named[i - 1].column >= 3);
          });
        }
      }
    }
  });

  it("fits whole months and pages through them", () => {
    const starts = [0, 5, 9, 13, 18];
    assert.equal(windowStart(starts, 22, 10), 13);
    assert.equal(windowStart(starts, 13, 10), 5);
    assert.equal(windowStart(starts, 22, 3), 19);
    assert.equal(laterEnd(starts, 13, 22, 10), 22);
    assert.equal(laterEnd(starts, 5, 22, 10), 13);
  });

  it("shades by quarters", () => {
    const steps = stepsOf([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(steps, [1, 3, 5, 7]);
    assert.deepEqual(
      [0, 1, 3, 6, 9].map((n) => shadeOf(n, steps)),
      [0, 1, 2, 3, 4],
    );
    assert.deepEqual(stepsOf([0]), [1, 2, 3, 4]);
  });

  it("finds the total, the longest run and the earliest best day", () => {
    const read = counts(
      ["2028-02-28", 0.1],
      ["2028-02-29", 0.2],
      ["2028-03-01", 4],
      ["2028-03-03", 4],
      ["2029-01-01", 99],
    );
    assert.deepEqual(summarise(read, year(2028)), { total: 8.3, run: 3, best: { date: "2028-03-01", count: 4 } });
    assert.deepEqual(summarise(counts(), year(2028)), { total: 0, run: 0, best: null });
  });
});
