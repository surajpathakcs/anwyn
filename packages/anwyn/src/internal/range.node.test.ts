import assert from "node:assert/strict";
import { it } from "node:test";
import { partsOf } from "./parts";
import { add, rangeOf, toggle } from "./range";

const keys = ["a", "b", "c", "d"];

it("rangeOf runs from the first click to the second, either way", () => {
  assert.deepEqual(rangeOf(keys, "b", "d"), ["b", "c", "d"]);
  assert.deepEqual(rangeOf(keys, "c", "a"), ["c", "b", "a"]);
  assert.deepEqual(rangeOf(keys, "b", "b"), ["b"]);
  assert.deepEqual(rangeOf(keys, "gone", "c"), ["c"]);
  assert.deepEqual(rangeOf(keys, "a", "gone"), []);
});

it("toggle and add keep the order things were picked in", () => {
  assert.deepEqual(toggle(["c", "a"], "b"), ["c", "a", "b"]);
  assert.deepEqual(toggle(["c", "a", "b"], "a"), ["c", "b"]);
  assert.deepEqual(add(["c"], ["a", "b", "c"]), ["c", "a", "b"]);
});

it("partsOf names digits from the right", () => {
  const ids = (text: string): string[] => partsOf(text).map((part) => `${part.id}=${part.text}`);
  assert.deepEqual(ids("9 selected"), ["digit-0=9", "words-0= selected"]);
  assert.deepEqual(ids("10 selected"), ["digit-1=1", "digit-0=0", "words-0= selected"]);
  assert.deepEqual(ids("All of them"), ["words-0=All of them"]);
});
