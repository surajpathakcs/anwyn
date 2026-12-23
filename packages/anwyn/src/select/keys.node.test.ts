import assert from "node:assert/strict";
import { it } from "node:test";
import { firstOf, moveTo } from "./keys";

const rows = (pattern: string) => Array.from(pattern, (c, i) => ({ value: `${i}`, label: c, disabled: c === "x" }));

it("moveTo steps over disabled rows and stops at the ends", () => {
  const options = rows("xaxbx");
  assert.equal(firstOf(options), 1);
  assert.equal(moveTo("ArrowDown", 1, options), 3);
  assert.equal(moveTo("ArrowDown", 3, options), 3);
  assert.equal(moveTo("ArrowUp", 3, options), 1);
  assert.equal(moveTo("ArrowUp", 1, options), 1);
  assert.equal(moveTo("Home", 3, options), 1);
  assert.equal(moveTo("End", 1, options), 3);
  assert.equal(moveTo("a", 1, options), null);
});

it("moveTo goes eight rows at a time by page, and stays put when nothing can be chosen", () => {
  const options = rows("abcdefghijkl");
  assert.equal(moveTo("PageDown", 1, options), 9);
  assert.equal(moveTo("PageDown", 9, options), 11);
  assert.equal(moveTo("PageUp", 9, options), 1);
  assert.equal(moveTo("ArrowDown", -1, rows("xx")), -1);
  assert.equal(moveTo("End", -1, []), -1);
});
