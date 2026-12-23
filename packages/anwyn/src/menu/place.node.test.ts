import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { placeRoot, placeSub } from "./place";
import { aiming } from "./safe";

const view = { width: 800, height: 600 };
const size = { width: 200, height: 250 };
const how = { align: "start" as const, rtl: false, gap: 6 };

describe("menu place", () => {
  it("grows down from the start corner", () => {
    const to = placeRoot({ left: 100, top: 50, width: 80, height: 40 }, size, view, how);
    assert.deepEqual(to, { left: 100, top: 96, x: "left", y: "top" });
  });
  it("flips up and to the other edge when it would leave the window", () => {
    const to = placeRoot({ left: 700, top: 540, width: 80, height: 40 }, size, view, how);
    assert.deepEqual(to, { left: 580, top: 284, x: "right", y: "bottom" });
  });
  it("puts a submenu on the other side when there is no room", () => {
    const parent = { left: 580, top: 100, width: 200, height: 200 };
    const to = placeSub({ left: 585, top: 140, width: 190, height: 36 }, parent, size, view, { rtl: false, inset: 5 });
    assert.deepEqual(to, { left: 382, top: 135, x: "right", y: "top" });
  });
});

describe("safe triangle", () => {
  const sub = { left: 200, top: 0, width: 150, height: 200 };
  it("forgives a diagonal move towards the submenu", () => {
    assert.equal(aiming({ x: 100, y: 20 }, { x: 130, y: 45 }, sub), true);
  });
  it("does not forgive moving down or away", () => {
    assert.equal(aiming({ x: 100, y: 20 }, { x: 100, y: 60 }, sub), false);
    assert.equal(aiming({ x: 100, y: 20 }, { x: 80, y: 40 }, sub), false);
  });
});
