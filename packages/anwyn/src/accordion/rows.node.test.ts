import assert from "node:assert/strict";
import { it } from "node:test";
import { moveTo, toggle } from "./rows";

it("toggle keeps one row open, or several", () => {
  assert.deepEqual(toggle([], "a", false), ["a"]);
  assert.deepEqual(toggle(["a"], "b", false), ["b"]);
  assert.deepEqual(toggle(["a"], "a", false), []);
  assert.deepEqual(toggle(["a"], "b", true), ["a", "b"]);
  assert.deepEqual(toggle(["a", "b"], "a", true), ["b"]);
  assert.deepEqual(toggle(["a"], "a", false, true), ["a"]);
});

it("moveTo goes round the ends, past disabled rows", () => {
  const rows = [false, true, false, false];
  assert.equal(moveTo("ArrowDown", 0, rows), 2);
  assert.equal(moveTo("ArrowDown", 3, rows), 0);
  assert.equal(moveTo("ArrowUp", 2, rows), 0);
  assert.equal(moveTo("ArrowUp", 0, rows), 3);
  assert.equal(moveTo("Home", 3, rows), 0);
  assert.equal(moveTo("End", 0, rows), 3);
  assert.equal(moveTo("a", 0, rows), null);
});
