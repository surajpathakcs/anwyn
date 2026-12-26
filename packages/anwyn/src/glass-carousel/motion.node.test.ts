import assert from "node:assert/strict";
import { it } from "node:test";
import { carried, draw, FASTEST, SETTLE } from "./motion";

const run = (speed: number, to: number, hz: number): { most: number; seconds: number } => {
  const motion = { at: 0, speed };
  let most = 0;
  for (let i = 1; i < hz * 10; i++) {
    const there = draw(motion, to, SETTLE, 1 / hz, 0.05);
    most = Math.max(most, motion.at);
    if (there) return { most, seconds: i / hz };
  }
  throw new Error("never came to rest");
};

it("comes to rest on its goal without running past it", () => {
  for (const speed of [0, 500, 2000, FASTEST]) {
    const to = Math.max(300, carried(0, speed));
    assert.ok(run(speed, to, 60).most <= to + 1e-9, `${speed}`);
  }
});

it("takes its time, and as long at any refresh rate", () => {
  const { seconds } = run(0, 400, 60);
  assert.ok(seconds > 1 && seconds < 3, `${seconds}`);
  assert.ok(Math.abs(run(0, 400, 144).seconds - seconds) < 0.05);
});

it("no throw is faster than the fastest", () => {
  assert.equal(carried(0, 1e6), carried(0, FASTEST));
});
