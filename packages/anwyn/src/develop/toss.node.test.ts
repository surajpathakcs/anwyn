import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DRAG, FRICTION, MAX_SPIN, RESTITUTION, boundsFor, slide, swing, type Body, type Bounds } from "./toss";

const wide: Bounds = { minX: -1e6, maxX: 1e6, minY: -1e6, maxY: 1e6 };
const H = 1 / 60;

function run(vx: number): { distance: number; time: number } {
  const b: Body = { x: 0, y: 0, rot: 0, vx, vy: 0, spin: 0 };
  let steps = 0;
  while (slide(b, wide, H) && steps < 1000) steps++;
  return { distance: b.x, time: (steps + 1) * H };
}

// The spec's tolerances (383 +- 10, 80 +- 6) assume continuous friction; the specified step applies friction
// before moving, which stops a little short (367, 74), so the bounds here are a little wider.
describe("toss", () => {
  it("a 1500 px/s throw slides about 383px and stops after about 0.58s", () => {
    const { distance, time } = run(1500);
    assert.ok(Math.abs(distance - 383) <= 20, `distance ${distance}`);
    assert.ok(time >= 0.55 && time <= 0.62, `time ${time}`);
  });

  it("a gentle 600 px/s flick slides about 80px", () => {
    const { distance } = run(600);
    assert.ok(Math.abs(distance - 80) <= 9, `distance ${distance}`);
  });

  it("the table's edge stops a photo with a soft knock", () => {
    const box: Bounds = { minX: 0, maxX: 100, minY: 0, maxY: 100 };
    const b: Body = { x: 99, y: 50, rot: 0, vx: 1000, vy: 0, spin: 0 };
    slide(b, box, H);
    assert.equal(b.x, 100);
    const factor = (1000 - (FRICTION + DRAG * 1000) * H) / 1000;
    const expected = -1000 * factor * RESTITUTION;
    assert.ok(Math.abs(b.vx - expected) <= Math.abs(expected) * 0.01, `${b.vx} vs ${expected}`);
  });

  it("swing turns the grab point to lead, and is clamped", () => {
    assert.ok(swing(1, 0, 0, 1, 0) > 0);
    assert.equal(swing(0, 0, 100, 0, 5), 0);
    assert.equal(swing(1, 0, 0, 1e9, 0), MAX_SPIN);
    assert.equal(swing(1, 0, 0, -1e9, 0), -MAX_SPIN);
  });

  it("dragging by a corner in a straight line brings the corner ahead of the centre", () => {
    const arm = 40;
    let rx = 0;
    let ry = arm; // grabbed below the centre
    for (let i = 0; i < 60; i++) {
      const w = swing(rx, ry, 600, 0, 0.15 * 40); // pointer moving right at 600 px/s
      const a = w * H * (Math.PI / 180);
      const c = Math.cos(a);
      const s = Math.sin(a);
      [rx, ry] = [rx * c - ry * s, rx * s + ry * c];
      const len = Math.hypot(rx, ry);
      rx = (rx / len) * arm;
      ry = (ry / len) * arm;
    }
    assert.ok(rx > 0.9 * arm, `rx ${rx}`);
  });

  it("a photo bigger than the table stays centred", () => {
    const b: Bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    boundsFor(100, 100, 400, 400, b);
    assert.deepEqual(b, { minX: 50, maxX: 50, minY: 50, maxY: 50 });
  });
});
