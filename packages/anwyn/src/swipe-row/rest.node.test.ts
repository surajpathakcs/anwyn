import assert from "node:assert/strict";
import { it } from "node:test";
import { axis, follow, fullAt, give, rest, shares, spring } from "./rest";

it("decides a direction after 6px", () => {
  assert.equal(axis(5, 3), null);
  assert.equal(axis(-7, 3), "x");
  assert.equal(axis(4, 9), "y");
});

it("gives past the last action, and follows the finger when it may go all the way", () => {
  assert.equal(follow(100, 150, false), 100);
  assert.equal(follow(250, 150, true), 250);
  assert.equal(follow(-250, 150, false), -(150 + give(100, 64)));
  assert.ok(follow(1000, 0, true) < 24);
});

it("widens each action in turn", () => {
  assert.deepEqual(shares(40, [76, 76]), [40, 0]);
  assert.deepEqual(shares(100, [76, 76]), [76, 24]);
  assert.deepEqual(shares(300, [76, 76]), [76, 76]);
});

it("rests closed, open or done", () => {
  const at = { width: 400, total: 152, full: true, speed: 0 };
  assert.equal(rest({ ...at, x: -70 }), "closed");
  assert.equal(rest({ ...at, x: -80 }), "open");
  assert.equal(rest({ ...at, x: -20, speed: -600 }), "open");
  assert.equal(rest({ ...at, x: -300, speed: 600 }), "closed");
  assert.equal(rest({ ...at, x: 230 }), "full");
  assert.equal(rest({ ...at, x: 230, full: false }), "open");
  assert.equal(rest({ ...at, x: 100, speed: 3000 }), "open");
  assert.equal(rest({ ...at, x: 230, total: 0 }), "closed");
  assert.equal(fullAt(400, 152), 400 * 0.55);
  assert.equal(fullAt(300, 228), 240);
});

it("springs to its place and stops there", () => {
  let now = { x: 0, speed: 900 };
  for (let i = 0; i < 90; i++) now = spring(now, 152, 1 / 60);
  assert.deepEqual(now, { x: 152, speed: 0 });
});
