import assert from "node:assert/strict";
import { it } from "node:test";
import { justify } from "./rows";

it("justify keeps the order and evens out the rows", () => {
  assert.deepEqual(justify([], 3), []);
  assert.deepEqual(justify([1, 1, 1, 1, 1, 1, 1, 1, 1], 3), [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
  ]);
  // A wide photo takes the room of two tall ones.
  assert.deepEqual(justify([2, 1, 1, 1, 1, 2], 3), [
    [0, 1, 2],
    [3, 4, 5],
  ]);
  assert.deepEqual(justify([1.5, 0.7, 0.7], 2), [[0], [1, 2]]);
});

it("justify leaves no photo alone at the end, and survives odd input", () => {
  assert.deepEqual(
    justify([1, 1, 1, 1], 3).map((row) => row.length),
    [4],
  );
  assert.deepEqual(justify([1, 1], 0), [[0], [1]]);
});
