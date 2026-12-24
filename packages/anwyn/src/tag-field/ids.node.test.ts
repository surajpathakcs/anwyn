import assert from "node:assert/strict";
import { it } from "node:test";
import { nameAll, rename } from "./ids";

it("the other tags keep their ids, also between two that read alike", () => {
  const start = nameAll(["a", "b", "a"]);
  assert.deepEqual(rename(start, ["b", "a"]).ids, [1, 2]);
  assert.deepEqual(rename(start, ["a", "b"]).ids, [0, 1]);
  assert.deepEqual(rename(start, ["a", "x", "b", "a"]).ids, [0, 3, 1, 2]);
  assert.deepEqual(rename(start, ["a", "B", "a"]).ids, [0, 3, 2]);
});

it("those that only moved keep theirs, and an id is never used again", () => {
  assert.deepEqual(rename(nameAll(["a", "b", "c"]), ["c", "b", "a"]).ids, [2, 1, 0]);
  const less = rename(nameAll(["a", "b"]), ["a"]);
  assert.deepEqual(rename(less, ["a", "c"]).ids, [0, 2]);
});
