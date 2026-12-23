import assert from "node:assert/strict";
import { it } from "node:test";
import { countOf } from "./count";
import { clean, firstChange, hold, moveCaret, paste } from "./digits";

it("keeps only digits, whatever they are written in", () => {
  assert.equal(clean(" 482-913\n", 6), "482913");
  assert.equal(clean("4829137", 6), "482913");
  assert.equal(clean("４８٢۹", 6), "4829");
  assert.equal(clean("code", 6), "");
});

it("holds the digit after the caret, but not past the last", () => {
  assert.deepEqual(hold(1, 1, 3), [1, 2]);
  assert.deepEqual(hold(3, 3, 3), [3, 3]);
  assert.deepEqual(hold(0, 3, 3), [0, 3]);
  assert.deepEqual(hold(5, 9, 3), [3, 3]);
});

it("pastes a whole code over everything, and a part over its own place", () => {
  assert.deepEqual(paste("111111", "482 913", [6, 6], 6), { code: "482913", at: 6 });
  assert.deepEqual(paste("123456", "99", [1, 2], 6), { code: "199456", at: 3 });
  assert.deepEqual(paste("12", "99", [2, 2], 6), { code: "1299", at: 4 });
  assert.deepEqual(paste("123", "7", [0, 3], 6), { code: "7", at: 1 });
});

it("moves within what's filled", () => {
  assert.equal(moveCaret("ArrowLeft", 0, 3), 0);
  assert.equal(moveCaret("ArrowRight", 3, 3), 3);
  assert.equal(moveCaret("End", 0, 3), 3);
  assert.equal(moveCaret("a", 0, 3), null);
});

it("finds where a change began", () => {
  assert.equal(firstChange("12", "1234"), 2);
  assert.equal(firstChange("123", "193"), 1);
  assert.equal(firstChange("123", "12"), 2);
});

it("counts, and says when the end is near", () => {
  assert.deepEqual(countOf(19, 24), { text: "19/24", near: false });
  assert.deepEqual(countOf(20, 24), { text: "20/24", near: true });
  assert.equal(countOf(0, 0).near, false);
});
