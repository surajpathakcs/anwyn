import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fanPlace, fanStep } from "./fan";

describe("fan", () => {
  it("keeps cards 15em apart up to six, then closer", () => {
    assert.equal(fanStep(1), 15);
    assert.equal(fanStep(6), 15);
    assert.equal(fanStep(11), 7.5);
  });
  it("curves the outer cards down and turns them out", () => {
    assert.deepEqual(fanPlace(0, 3, 15, null, null), { x: -15, y: 0.7, rot: -5, s: 1, u: -1 });
    assert.deepEqual(fanPlace(1, 3, 15, null, null), { x: 0, y: 0, rot: 0, s: 1, u: 0 });
  });
  it("lifts a hovered card and slides its neighbours clear", () => {
    assert.deepEqual(fanPlace(1, 3, 15, 1, null), { x: 0, y: -3.5, rot: 0, s: 1.05, u: 0 });
    assert.equal(fanPlace(2, 3, 15, 1, null).x, 27);
    assert.equal(fanPlace(0, 3, 15, 1, null).x, -17);
  });
  it("opens a gap for a card coming back", () => {
    assert.equal(fanPlace(0, 3, 15, null, 1).x, -26.5);
    assert.equal(fanPlace(2, 3, 15, null, 1).x, 26.5);
    assert.equal(fanPlace(1, 3, 15, 1, 1).y, 0);
  });
});
