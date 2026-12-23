import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { place } from "./place";

const view = { width: 400, height: 600 };
const small = { width: 200, height: 200 };
const tall = { width: 200, height: 1000 };

describe("placing the list", () => {
  it("lays the row exactly over the button", () => {
    assert.deepEqual(place({ view, list: small, left: 50, button: 300, row: 60 }), {
      left: 50,
      top: 240,
      height: 200,
      scroll: 0,
    });
  });
  it("keeps 8px from every edge", () => {
    const high = place({ view, list: small, left: -20, button: 30, row: 180 });
    assert.deepEqual([high.left, high.top], [8, 8]);
    const low = place({ view, list: small, left: 380, button: 580, row: 20 });
    assert.deepEqual([low.left, low.top], [192, 392]);
  });
  it("scrolls a list taller than the window until the row is over the button", () => {
    const { top, height, scroll } = place({ view, list: tall, left: 50, button: 300, row: 500 });
    assert.deepEqual([top, height], [8, 584]);
    assert.equal(top + 500 - scroll, 300);
  });
  it("never scrolls past the ends", () => {
    assert.equal(place({ view, list: tall, left: 50, button: 300, row: 20 }).scroll, 0);
    assert.equal(place({ view, list: tall, left: 50, button: 300, row: 980 }).scroll, 416);
  });
});
