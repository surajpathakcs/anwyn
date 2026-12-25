import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mulberry32 } from "../internal/math";
import { EDGE, layOut, type Tag } from "./layout";
import { createMotion } from "./motion";

const tag = (more: Partial<Tag>): Tag => ({
  x: 200,
  y: 200,
  z: 0.9,
  width: 60,
  height: 20,
  chosen: false,
  side: -1,
  ...more,
});

describe("names on the world", () => {
  it("never lie on each other or hang out of the picture, however many there are", () => {
    const random = mulberry32(7);
    for (let round = 0; round < 60; round++) {
      const tags = Array.from({ length: 40 }, (_, i) =>
        tag({ x: random() * 400, y: random() * 400, z: random() * 2 - 1, width: 30 + random() * 90, chosen: i === 3 }),
      );
      const boxes = layOut(tags, 400, 400).flatMap(({ side, left, top }, i) =>
        side < 0 ? [] : [{ i, left, top, right: left + tags[i].width, bottom: top + tags[i].height }],
      );
      for (const a of boxes) {
        assert.ok(a.left >= 0 && a.top >= 0 && a.right <= 400 && a.bottom <= 400);
        assert.ok(tags[a.i].z > 0);
        for (const b of boxes)
          assert.ok(a === b || a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom);
      }
    }
  });
  it("shows the chosen one whenever it's on this side, also in a corner", () => {
    const [spot] = layOut([tag({ x: 398, y: 4, z: 0.02, width: 180, height: 80, chosen: true })], 400, 400);
    assert.ok(spot.side >= 0 && spot.left === 220 && spot.top >= 0);
  });
  it("hides those near the edge and behind", () => {
    assert.deepEqual(
      layOut([tag({ z: EDGE / 2 }), tag({ z: -0.5, chosen: true })], 400, 400).map(({ side }) => side),
      [-1, -1],
    );
  });
  it("keeps a name on the side it had", () => {
    assert.equal(layOut([tag({ side: 3 })], 400, 400)[0].side, 3);
  });
});

describe("turning", () => {
  const run = (m: ReturnType<typeof createMotion>, seconds: number, dt = 1 / 60): number => {
    let frames = 0;
    for (let t = 0; t < seconds && m.step(dt, false); t += dt) frames++;
    return frames * dt;
  };
  it("goes the short way round, never past, and stops", () => {
    const m = createMotion({ lat: 0, lng: 170 });
    m.to({ lat: 20, lng: -170 }, false);
    let far = 0;
    for (let i = 0; i < 600 && m.step(1 / 60, false); i++) {
      assert.ok(Math.abs(m.lng) >= 169.9, `the long way: ${String(m.lng)}`);
      far = Math.max(far, m.lat);
    }
    assert.ok(far <= 20.001);
    assert.deepEqual([m.lat, m.lng], [20, -170]);
    assert.equal(m.step(1 / 60, false), false);
  });
  it("glides on after a push, the same way at any frame rate", () => {
    const at = [1 / 120, 1 / 30].map((dt) => {
      const m = createMotion({ lat: 0, lng: 0 });
      m.release(0, 90);
      assert.ok(run(m, 9, dt) < 4);
      return m.lng;
    });
    assert.ok(at[0] > 38 && Math.abs(at[0] - at[1]) < 0.6, at.join());
  });
  it("can be caught while it's on its way, and stays upright", () => {
    const m = createMotion({ lat: 0, lng: 0 });
    m.to({ lat: 0, lng: 90 }, false);
    run(m, 0.3);
    const { lng } = m;
    m.hold();
    run(m, 1);
    assert.equal(m.lng, lng);
    m.move(500, 0);
    run(m, 2);
    assert.ok(m.lat <= 72);
  });
  it("turns slowly by itself for as long as it's asked to", () => {
    const m = createMotion({ lat: 0, lng: 0 });
    for (let i = 0; i < 120; i++) assert.ok(m.step(1 / 60, true));
    assert.ok(m.lng > 4 && m.lng < 10);
  });
});
