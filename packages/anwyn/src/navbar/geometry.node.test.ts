import assert from "node:assert/strict";
import { it } from "node:test";
import { sheetLeft, travel } from "./geometry";

it("centres the sheet, and keeps it inside the bar", () => {
  assert.equal(sheetLeft(500, 200, 1000, 12), 400);
  assert.equal(sheetLeft(50, 200, 1000, 12), 12);
  assert.equal(sheetLeft(980, 200, 1000, 12), 788);
  assert.equal(sheetLeft(100, 400, 320, 12), 12);
});

it("hides going down, returns going up, and ignores small moves", () => {
  const down = travel({ at: 0, hidden: false }, 300, 64);
  assert.deepEqual(down, { at: 300, hidden: true });
  assert.equal(travel(down, 297, 64), down);
  assert.deepEqual(travel(down, 280, 64), { at: 280, hidden: false });
  assert.deepEqual(travel(down, 20, 64), { at: 20, hidden: false });
});
