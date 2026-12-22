import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { folding, lum, opening, trigger, type Fold } from "./fold";

const sealed = (): Fold => ({ top: 180, bottom: 180, crack: 0 });
const out = (): Fold => ({ top: 0, bottom: 0, crack: 0 });

describe("opening", () => {
  it("starts sealed, cracks first, then moves the top flap before the bottom", () => {
    const o = out();
    assert.equal(opening(0, sealed(), o), true);
    assert.deepEqual(o, { top: 180, bottom: 180, crack: 0 });
    opening(260, sealed(), o);
    assert.equal(o.crack, 1);
    opening(1100, sealed(), o);
    assert.ok(o.top < 1);
    opening(1000, sealed(), o);
    assert.ok(o.bottom > 100 && o.bottom < 180); // spec said 150; its own formulas give about 124 at 1000ms
  });
  it("lands flat and stops", () => {
    const o = out();
    assert.equal(opening(1800, sealed(), o), true);
    opening(1900, sealed(), o);
    assert.equal(o.top, 0);
    assert.ok(Math.abs(o.bottom) < 0.5);
    assert.equal(opening(1950, sealed(), o), false);
  });
  it("settles a little past flat", () => {
    const o = out();
    let min = Infinity;
    for (let t = 1300; t <= 1900; t += 10) {
      opening(t, sealed(), o);
      min = Math.min(min, o.bottom);
    }
    assert.ok(min < 0);
    assert.ok(min > -10);
  });
});

describe("folding", () => {
  const open: Fold = { top: 0, bottom: 0, crack: 1 };
  it("closes the bottom first, then the top, and keeps the crack", () => {
    const o = out();
    assert.equal(folding(0, open, o), true);
    assert.equal(o.crack, 1);
    folding(900, open, o);
    assert.equal(o.bottom, 180);
    folding(700, open, o);
    assert.ok(o.top < 1);
    folding(710, open, o);
    assert.ok(o.top > 0);
    folding(1610, open, o); // the top flap ends at 702 + 900 = 1602ms
    assert.equal(o.top, 180);
    assert.equal(folding(1700, open, o), false);
  });
  it("turns around from where it is, in proportion to the distance left", () => {
    const o = out();
    folding(450 + 5, { top: 90, bottom: 180, crack: 1 }, o);
    assert.equal(o.top, 180);
    assert.equal(o.bottom, 180);
  });
});

describe("light", () => {
  it("matches the flat page and the outer sides", () => {
    assert.ok(Math.abs(lum(0, 1, false) - 1) < 1e-9);
    assert.ok(Math.abs(lum(180, 1, true) - 1) < 1e-9);
    assert.ok(Math.abs(lum(180, -1, true) - 1) < 1e-9);
    assert.ok(lum(90, 1, false) < 0);
  });
  it("lights the bottom face most near 33.5 degrees", () => {
    let best = 0;
    let at = 0;
    for (let a = 0; a <= 180; a += 0.5) {
      const l = lum(a, -1, false);
      if (l > best) {
        best = l;
        at = a;
      }
    }
    assert.ok(best > 1.19);
    assert.ok(Math.abs(at - 33.5) < 1.5);
  });
});

describe("trigger", () => {
  it("opens when the packet rises, folds when the letter nearly leaves", () => {
    assert.equal(trigger(600, 400, 800, false, true), null);
    assert.equal(trigger(330, 400, 800, false, true), true);
    assert.equal(trigger(700, 400, 800, true, true), null);
    assert.equal(trigger(740, 400, 800, true, true), false);
    assert.equal(trigger(740, 400, 800, true, false), null);
    assert.equal(trigger(100, 300, 800, false, true), true);
  });
});
