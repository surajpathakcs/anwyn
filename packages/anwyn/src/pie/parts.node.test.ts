import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { partsOf, percents, slicePath } from "./parts";

const of = (...values: number[]) => values.map((value, i) => ({ id: String(i), name: `n${i}`, value }));

describe("the parts of a pie", () => {
  it("puts the smallest together, and keeps the others in their order", () => {
    const parts = partsOf(of(5, 1, 9, 2, 7), 4, "Rest");
    assert.deepEqual(
      parts.map(({ name, value, ink }) => [name, value, ink]),
      [
        ["n0", 5, 1],
        ["n2", 9, 2],
        ["n4", 7, 3],
        ["Rest", 3, 0],
      ],
    );
    assert.equal(partsOf(of(1, 2, 3, 4, 5, 6), 6, "").length, 6);
  });
  it("takes what can't be drawn as nothing", () => {
    assert.deepEqual(
      partsOf(of(-3, NaN, Infinity, 2), 6, "").map((p) => p.value),
      [0, 0, 0, 2],
    );
  });
  it("has percents that add up to a hundred", () => {
    for (const values of [[1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [0.1, 0.2, 99.7], [5], [333, 333, 334]])
      assert.equal(
        percents(values).reduce((a, b) => a + b, 0),
        100,
        String(values),
      );
    assert.deepEqual(percents([1, 1, 1]), [34, 33, 33]);
    assert.deepEqual(percents([0, 0]), [0, 0]);
  });
  it("draws a slice of any size with no broken number", () => {
    for (const inner of [0, 68])
      for (const [a, b] of [
        [0, 1],
        [0, 0.0001],
        [0.2, 0.9],
        [0.5, 0.5],
        [0.99, 1],
      ]) {
        const d = slicePath(a, b, 100, inner, 2.5);
        assert.ok(!/NaN|Infinity|e-/.test(d), d);
        assert.equal(d === "", a === b);
      }
  });
});
