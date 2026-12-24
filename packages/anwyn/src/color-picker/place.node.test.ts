import assert from "node:assert/strict";
import { it } from "node:test";
import { place } from "./place";

const view = { width: 400, height: 700 };
const size = { width: 280, height: 300 };

it("puts the picker under its field, above it, or over it", () => {
  const field = { left: 40, top: 100, width: 300, height: 56 };
  assert.deepEqual(place(field, size, view, false), { left: 40, top: 164, above: false, room: 528 });
  assert.equal(place(field, size, view, true).left, 60);
  assert.deepEqual(place({ ...field, top: 600 }, size, view, false), { left: 40, top: 292, above: true, room: 584 });
  assert.equal(place({ ...field, left: 300 }, size, view, false).left, 112);
  const low = place(field, size, { width: 400, height: 300 }, false);
  assert.deepEqual([low.room, low.top], [240, 52]);
});
