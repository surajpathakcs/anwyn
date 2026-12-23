import assert from "node:assert/strict";
import { it } from "node:test";
import { coast, resting, show, spring } from "./motion";

const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

it("springs without overshoot, the same at any frame rate", () => {
  let fine = { at: 0, speed: 0 };
  for (let i = 0; i < 120; i++) {
    fine = spring(fine, 80, 1 / 120);
    assert.ok(fine.at <= 80);
  }
  let coarse = { at: 0, speed: 0 };
  for (let i = 0; i < 30; i++) coarse = spring(coarse, 80, 1 / 30);
  near(fine.at, coarse.at);
  assert.ok(resting(fine, 80));
});

it("coasts at the speed of the hand and stops at the ends", () => {
  assert.deepEqual(coast(50, 50, 100), { to: 80, rate: 1 / 0.3 });
  assert.deepEqual(coast(90, 90, 200), { to: 100, rate: 20 });
  assert.deepEqual(coast(99, 99, 500), { to: 100, rate: 30 });
  assert.equal(coast(100, 100, 200), null);
  assert.equal(coast(20, 60, -40), null);
});

it("shows itself by going 50, 58, 42, 50", () => {
  near(show(50, 0) ?? -1, 50);
  near(show(50, 0.6) ?? -1, 58);
  near(show(50, 1.5) ?? -1, 42);
  assert.equal(show(50, 2.2), null);
  near(show(98, 0.6) ?? -1, 100);
});
