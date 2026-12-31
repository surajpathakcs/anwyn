import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { copiesFor, curlOf, layStrip, nearestStop, placeOf, ratioOf, seenAt, stopFor, TURN, wrap } from "./strip";

const strip = layStrip([1, 2, 1], 100, 10); // 100, 200 and 100 wide

describe("the strip", () => {
  it("lies picture by picture and closes on itself", () => {
    assert.deepEqual(strip.widths, [100, 200, 100]);
    assert.deepEqual(strip.middles, [0, 160, 320]);
    assert.equal(strip.round, 430);
    assert.equal(layStrip([], 100, 10).middles.length, 0);
  });

  it("wraps to the nearest way round", () => {
    assert.equal(wrap(320, strip.round), -110);
    assert.equal(wrap(-320, strip.round), 110);
    assert.equal(wrap(100, strip.round), 100);
  });

  it("goes on for ever both ways", () => {
    assert.equal(placeOf(strip, 3), 430);
    assert.equal(placeOf(strip, -1), -110);
    for (const n of [-7, -1, 0, 2, 5, 12]) assert.equal(nearestStop(strip, placeOf(strip, n) + 20), n);
  });

  it("goes to a picture the short way", () => {
    assert.equal(stopFor(0, 6, 5), 6);
    assert.equal(stopFor(5, 6, 0), -1);
    assert.equal(stopFor(2, 6, 13), 14);
  });

  it("is repeated until it fills the window", () => {
    assert.equal(copiesFor(strip, 100), 1);
    assert.equal(copiesFor(strip, 1000), 4);
    assert.equal(copiesFor(layStrip([1], 100, 10), 1000), 1);
  });

  it("keeps ratios to what can be shown", () => {
    assert.deepEqual([undefined, 0, -1, NaN, 1.5, 99].map(ratioOf), [0.8, 0.8, 0.8, 0.8, 1.5, 4]);
  });
});

describe("the bend", () => {
  const curl = curlOf(1000, 400, 1);
  it("leaves the middle alone, and ends exactly at the window's edge", () => {
    assert.equal(seenAt(curl.flat, curl), curl.flat);
    assert.equal(seenAt(-120, curl), -120);
    assert.ok(Math.abs(seenAt(curl.flat + curl.radius * TURN, curl) - 500) < 1e-9);
  });
  it("squeezes more and more, never turns back, and is the same on both sides", () => {
    let before = seenAt(curl.flat, curl);
    let step = Infinity;
    for (let at = curl.flat + 10; at < 900; at += 10) {
      const now = seenAt(at, curl);
      assert.ok(now > before && now - before <= step + 1e-9);
      assert.equal(seenAt(-at, curl), -now);
      step = now - before;
      before = now;
    }
  });
  it("is flat at 0", () => {
    assert.equal(seenAt(480, { ...curl, amount: 0 }), 480);
  });
});
