import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hold, join, parse, percent, pull, set, share, squeeze, type Limit } from "./sizes";

const plain: Limit = { min: 10, max: 100, folds: false };
const folding: Limit = { min: 20, max: 100, folds: true };
const round = (sizes: number[]): number[] => sizes.map((size) => Math.round(size * 1000) / 1000);

describe("share and join", () => {
  it("shares what's left, and always makes 100", () => {
    assert.deepEqual(share([25, undefined, undefined]), [25, 37.5, 37.5]);
    assert.deepEqual(share([undefined, undefined]), [50, 50]);
    assert.deepEqual(round(share([80, 80])), [50, 50]);
    assert.deepEqual(round(share([100, undefined])), [66.667, 33.333]);
  });
  it("makes room for a pane that comes, and gives back a gone one's", () => {
    assert.deepEqual(join([60, 40, undefined], [undefined, undefined, 20]), [48, 32, 20]);
    assert.deepEqual(join([60, 20], [undefined, undefined]), [75, 25]);
    assert.deepEqual(join([undefined, undefined], [30, undefined]), [30, 70]);
  });
});

describe("pull", () => {
  const three = [plain, plain, plain];
  it("moves the edge between two", () => {
    assert.deepEqual(pull([30, 40, 30], three, 0, 15), [45, 25, 30]);
    assert.deepEqual(pull([30, 40, 30], three, 1, -15), [30, 25, 45]);
  });
  it("pushes on to the next at the smallest, and stops when all are", () => {
    assert.deepEqual(pull([30, 40, 30], three, 0, 40), [70, 10, 20]);
    assert.deepEqual(pull([30, 40, 30], three, 0, 90), [80, 10, 10]);
    assert.deepEqual(pull([30, 40, 30], three, 1, -90), [10, 10, 80]);
  });
  it("stops at the biggest, once the ones behind it are too", () => {
    const limits = [plain, { ...plain, max: 45 }, plain];
    assert.deepEqual(pull([30, 40, 30], limits, 1, 15), [40, 45, 15]);
    assert.deepEqual(pull([50, 50], [{ ...plain, max: 60 }, plain], 0, 30), [60, 40]);
  });
  it("holds a pane that folds at its smallest, until it's pulled half that further", () => {
    const limits = [folding, plain];
    assert.deepEqual(pull([30, 70], limits, 0, -10), [20, 80]);
    assert.deepEqual(pull([30, 70], limits, 0, -19.9), [20, 80]);
    assert.deepEqual(pull([30, 70], limits, 0, -20), [0, 100]);
    assert.deepEqual(pull([30, 70], limits, 0, -50, false), [20, 80], "not by a key");
  });
  it("opens a folded one the same way, or at once by a key", () => {
    const limits = [folding, plain];
    assert.deepEqual(pull([0, 100], limits, 0, 9), [0, 100]);
    assert.deepEqual(pull([0, 100], limits, 0, 10), [20, 80]);
    assert.deepEqual(pull([0, 100], limits, 0, 34), [34, 66]);
    assert.deepEqual(pull([0, 100], limits, 0, 5, false), [20, 80]);
    assert.deepEqual(pull([0, 60, 40], [folding, plain, plain], 1, 10), [0, 70, 30], "not from another edge");
  });
  it("doesn't fold what the others have no room for", () => {
    assert.deepEqual(pull([30, 70], [folding, { ...plain, max: 85 }], 0, -90), [20, 80]);
  });
  it("makes 100 and keeps to the limits, however it's pulled", () => {
    const limits = [folding, plain, { ...plain, max: 50 }, folding];
    for (let by = -100; by <= 100; by += 3.7)
      for (const edge of [0, 1, 2]) {
        const next = pull([22, 28, 26, 24], limits, edge, by);
        assert.ok(Math.abs(next.reduce((a, b) => a + b) - 100) < 1e-9);
        for (const [i, size] of next.entries()) {
          const { min, max, folds } = limits[i];
          assert.ok(
            (folds && size === 0) || (size >= min - 1e-9 && size <= max + 1e-9),
            `${edge} by ${by}: ${next.join()}`,
          );
        }
      }
  });
});

describe("set", () => {
  it("folds into the next, and opens out of it", () => {
    const limits = [folding, plain, plain];
    assert.deepEqual(set([25, 45, 30], limits, 0, 0), [0, 70, 30]);
    assert.deepEqual(set([0, 70, 30], limits, 0, 25), [25, 45, 30]);
    assert.deepEqual(set([40, 40, 20], [plain, plain, folding], 2, 0), [40, 60, 0]);
    assert.deepEqual(set([0, 25, 75], limits, 0, 30), [30, 10, 60]);
  });
  it("leaves it all when there's no room", () => {
    assert.deepEqual(set([50, 50], [folding, { ...plain, max: 60 }], 0, 0), [50, 50]);
  });
});

describe("the rest", () => {
  it("holds near a point, then catches up", () => {
    assert.equal(hold(25.9, [25], 1), 25);
    assert.equal(hold(26.5, [25], 1), 26);
    assert.equal(hold(23.5, [25], 1), 24);
    assert.equal(hold(27, [25], 1), 27);
    assert.equal(hold(40, [], 1), 40);
  });
  it("reads lengths", () => {
    assert.equal(percent(15, 800, 16, 16), 15);
    assert.equal(percent("12rem", 800, 10, 16), 24);
    assert.equal(percent("20em", 800, 10, 16), 25);
    assert.equal(percent("80px", 800, 10, 16), 10);
    assert.equal(percent("30%", 800, 10, 16), 30);
    assert.equal(percent("3 cats", 800, 10, 16), null);
  });
  it("squeezes the least sizes only when they're too much", () => {
    assert.equal(squeeze([plain, plain], [50, 50]), 1);
    assert.equal(
      squeeze(
        [
          { ...plain, min: 80 },
          { ...plain, min: 120 },
        ],
        [50, 50],
      ),
      0.5,
    );
    assert.equal(
      squeeze(
        [
          { ...plain, min: 80 },
          { ...plain, min: 100 },
        ],
        [0, 100],
      ),
      1,
    );
  });
  it("reads back only what fits", () => {
    assert.deepEqual(parse("[20,80]", 2), [20, 80]);
    for (const bad of [null, "", "[20]", "[50,90]", '["a","b"]', "[-10,110]", "{}"]) assert.equal(parse(bad, 2), null);
  });
});
