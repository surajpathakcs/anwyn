import assert from "node:assert/strict";
import { it } from "node:test";
import { flip, nearest, stopOf, walk } from "./walk";

const options = ["a", "b", "c", "d"].map((value) => ({ value, disabled: value === "c" }));

it("walk goes past what is disabled, round the ends, and the other way from right to left", () => {
  assert.equal(walk("ArrowRight", 1, options, false), 3);
  assert.equal(walk("ArrowRight", 3, options, false), 0);
  assert.equal(walk("ArrowRight", 1, options, true), 0);
  assert.equal(walk("End", 0, options, false), 3);
  assert.equal(walk("a", 0, options, false), null);
  assert.equal(walk("End", 0, [], false), null);
});

it("stopOf keeps one stop, never on a disabled one", () => {
  assert.equal(stopOf(options, "b", ["d"]), 1);
  assert.equal(stopOf(options, null, ["c", "d"]), 3);
  assert.equal(stopOf(options, "c", []), 0);
  assert.equal(stopOf([], null, []), -1);
});

it("flip keeps the order of the options", () => {
  assert.deepEqual(flip(options, ["d", "b"], "a"), ["a", "b", "d"]);
  assert.deepEqual(flip(options, ["a", "b"], "a"), ["b"]);
});

it("nearest never leaves the ends, and passes over what can't be chosen", () => {
  const spans = [{ left: 0, right: 10 }, null, { left: 20, right: 30 }];
  assert.deepEqual(
    [-50, 5, 14, 16, 99].map((x) => nearest(spans, x)),
    [0, 0, 0, 2, 2],
  );
  assert.equal(nearest([null], 5), -1);
});
