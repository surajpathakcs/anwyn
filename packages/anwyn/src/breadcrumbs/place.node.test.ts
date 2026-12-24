import assert from "node:assert/strict";
import { it } from "node:test";
import { place } from "./place";

const view = { width: 400, height: 600 };
const size = { width: 200, height: 160 };

it("puts the menu under the dots, or over them, and never outside the window", () => {
  const dots = { left: 60, right: 90, top: 100, bottom: 130 };
  assert.deepEqual(place(dots, size, view, false), { left: 60, top: 136, up: false });
  assert.deepEqual(place({ ...dots, left: 300, right: 330 }, size, view, false).left, 192);
  assert.deepEqual(place({ ...dots, left: 300, right: 330 }, size, view, true).left, 130);
  assert.deepEqual(place(dots, size, view, true).left, 8);
  assert.deepEqual(place({ ...dots, top: 550, bottom: 580 }, size, view, false), { left: 60, top: 384, up: true });
  assert.equal(place(dots, { width: 900, height: 900 }, view, false).top, 8);
});
