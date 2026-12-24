import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cells, count, gap, hold, read } from "./pages";

describe("cells", () => {
  it("shows every page when they fit", () => {
    assert.deepEqual(cells(3, 7, 1), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(cells(1, 1, 1), [1]);
  });
  it("opens a gap on the far side, and one on each in the middle", () => {
    assert.deepEqual(cells(4, 40, 1), [1, 2, 3, 4, 5, "after", 40]);
    assert.deepEqual(cells(5, 40, 1), [1, "before", 4, 5, 6, "after", 40]);
    assert.deepEqual(cells(37, 40, 1), [1, "before", 36, 37, 38, 39, 40]);
    assert.deepEqual(cells(20, 40, 0), [1, "before", 20, "after", 40]);
  });
  it("is always as long, always has the page, and no gap stands for one page", () => {
    for (const around of [0, 1, 2, 3])
      for (const pages of [8, 12, 40, 1000]) {
        const length = cells(1, pages, around).length;
        for (let page = 1; page <= pages; page++) {
          const row = cells(page, pages, around);
          assert.equal(row.length, length);
          assert.ok(row.includes(page));
          for (const [i, cell] of row.entries()) {
            if (typeof cell === "number") continue;
            const [from, to] = gap(row, i);
            assert.ok(to > from, `${page} of ${pages}: ${row.join(" ")}`);
          }
        }
      }
  });
});

describe("numbers", () => {
  it("holds what it's given to the pages there are", () => {
    assert.equal(count(0), 1);
    assert.equal(count(Number.NaN), 1);
    assert.equal(count(3.9), 3);
    assert.equal(hold(99, 40), 40);
    assert.equal(hold(-1, 40), 1);
  });
  it("reads what's typed", () => {
    assert.equal(read(" 12 ", 40), 12);
    assert.equal(read("999", 40), 40);
    assert.equal(read("0", 40), 1);
    assert.equal(read("１２", 40), 12); // typed full width
    assert.equal(read("", 40), null);
    assert.equal(read("ten", 40), null);
    assert.equal(read("-3", 40), null);
  });
});
