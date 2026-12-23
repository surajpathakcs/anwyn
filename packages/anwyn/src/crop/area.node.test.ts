import assert from "node:assert/strict";
import { it } from "node:test";
import { areaOf, placeOf, quarter, quarterTurn, shotOf, unresist } from "./area";
import { ease, glide, type Axis } from "./motion";
import { resist } from "../internal/view";

const natural = { width: 800, height: 400 };
const frame = { width: 200, height: 200 };
const view = { scale: 2, x: 50, y: -20 };

it("areaOf is exact for all four turns", () => {
  // Covering takes 0.5 px a pixel either way up, so zoomed twice it's one for one.
  assert.deepEqual(areaOf(natural, 0, frame, view), { x: 250, y: 120, width: 200, height: 200, turn: 0 });
  assert.deepEqual(areaOf(natural, 90, frame, view), { x: 50, y: 320, width: 200, height: 200, turn: 90 });
  assert.deepEqual(areaOf(natural, 180, frame, view), { x: 250, y: 120, width: 200, height: 200, turn: 180 });
  assert.deepEqual(areaOf(natural, 270, frame, view), { x: 50, y: 320, width: 200, height: 200, turn: 270 });
});

it("areaOf stays within the photo", () => {
  assert.deepEqual(areaOf(natural, 0, frame, { scale: 1, x: 999, y: 0 }), {
    x: 0,
    y: 0,
    width: 400,
    height: 400,
    turn: 0,
  });
});

it("a quarter turn keeps the middle, and four come home", () => {
  let now = view;
  for (let turns = 0; turns < 4; turns++) now = quarterTurn(now, natural, quarter(turns), frame);
  assert.deepEqual(now, view);
  const next = quarterTurn(view, natural, 0, frame);
  const before = shotOf(view, 0, natural, frame);
  const after = shotOf(next, 1, natural, frame);
  assert.ok(Math.abs(before.fx - after.fx) < 1e-9 && Math.abs(before.fy - after.fy) < 1e-9);
  const place = placeOf(after);
  assert.ok(Math.abs(place.x - next.x) < 1e-9 && Math.abs(place.y - next.y) < 1e-9);
});

it("unresist undoes resist", () => {
  assert.equal(unresist(resist(160, 100), 100), 160);
  assert.equal(unresist(resist(-160, 100), 100), -160);
});

const run = (from: Axis, limit: number): Axis[] => {
  const seen = [from];
  for (let i = 0; i < 600 && (from.speed !== 0 || Math.abs(from.at) > limit); i++) {
    from = glide(from, limit, 1 / 60);
    seen.push(from);
  }
  return seen;
};

it("a throw glides on and rests inside the edges", () => {
  const free = run({ at: 0, speed: 200 }, 500).at(-1);
  assert.ok(free?.speed === 0 && free.at > 60 && free.at < 66);
  const thrown = run({ at: 0, speed: 3000 }, 100);
  assert.ok(Math.max(...thrown.map(({ at }) => at)) > 100);
  assert.deepEqual(thrown.at(-1), { at: 100, speed: 0 });
});

it("what is let go past an edge springs back without crossing it", () => {
  const seen = run({ at: -160, speed: 0 }, 100);
  assert.ok(seen.every(({ at }) => at <= -100));
  assert.deepEqual(seen.at(-1), { at: -100, speed: 0 });
});

it("ease runs from 0 to 1, fast at first", () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.ok(ease(0.25) > 0.7);
});
