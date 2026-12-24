import assert from "node:assert/strict";
import { it } from "node:test";
import { barOn, isAtEnd, scrollFor, scrolls, staysAtEnd } from "./measure";

const reach = (view: number, total: number, at = 0) => ({ view, total, at });

it("barOn is as long as what is seen, and never too short to hold", () => {
  assert.deepEqual(barOn(200, reach(200, 800)), { length: 50, travel: 150 });
  assert.deepEqual(barOn(200, reach(200, 90000)), { length: 28, travel: 172 });
  assert.deepEqual(barOn(60, reach(60, 9000)), { length: 28, travel: 32 });
  assert.deepEqual(barOn(200, reach(200, 200)), { length: 0, travel: 0 });
  assert.deepEqual(barOn(0, reach(0, 500)), { length: 0, travel: 0 });
  // Too short for a bar that goes anywhere.
  for (const rail of [20, 30, 50]) assert.deepEqual(barOn(rail, reach(rail, 9000)), { length: 0, travel: 0 });
});

it("scrollFor is the way back from the bar to the scroller, and keeps to its ends", () => {
  const long = reach(200, 800);
  assert.deepEqual(
    [-10, 0, 75, 150, 999].map((px) => scrollFor(px, 150, long)),
    [0, 0, 300, 600, 600],
  );
  assert.equal(scrollFor(10, 0, long), 0);
});

it("a pixel or two is nothing to scroll, and near the end is the end", () => {
  assert.equal(scrolls(reach(200, 200.4)), false);
  assert.equal(scrolls(reach(200, 202)), false);
  assert.equal(scrolls(reach(200, 203)), true);
  assert.equal(scrolls(reach(0, 100)), false);
  assert.equal(isAtEnd(reach(200, 800, 598.5)), true);
  assert.equal(isAtEnd(reach(200, 800, 590)), false);
});

it("staysAtEnd lets go only when it goes back", () => {
  // At the end, and then more came before it was heard of.
  assert.equal(staysAtEnd(true, 600, reach(200, 900, 600)), true);
  assert.equal(staysAtEnd(true, 600, reach(200, 800, 560)), false);
  assert.equal(staysAtEnd(false, 100, reach(200, 800, 300)), false);
  assert.equal(staysAtEnd(false, 580, reach(200, 800, 600)), true);
});
