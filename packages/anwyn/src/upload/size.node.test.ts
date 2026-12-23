import assert from "node:assert/strict";
import { it } from "node:test";
import { formatSize, splitName } from "./size";

it("formats sizes", () => {
  assert.equal(formatSize(0), "0 B");
  assert.equal(formatSize(999), "999 B");
  assert.equal(formatSize(1500), "1.5 KB");
  assert.equal(formatSize(2_400_000), "2.4 MB");
  assert.equal(formatSize(999_600), "1.0 MB");
});

it("keeps the ending of a name", () => {
  assert.deepEqual(splitName("harbour at dusk.jpeg"), ["harbour at ", "dusk.jpeg"]);
  assert.deepEqual(splitName("a.png"), ["", "a.png"]);
});
