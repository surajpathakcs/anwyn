import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { place } from "./place";

const base = {
  view: { width: 400, height: 600 },
  size: { width: 200, height: 100 },
  side: "bottom",
  align: "center",
  gap: 8,
  least: 160,
  rtl: false,
} as const;
const at = (left: number, top: number) => ({ left, top, width: 40, height: 40 });

describe("placing a panel", () => {
  it("goes under its button and grows from the middle of its edge", () => {
    assert.deepEqual(place({ ...base, anchor: at(180, 200) }), {
      left: 100,
      top: 248,
      side: "bottom",
      room: 344,
      origin: { x: 100, y: -8 },
      arrow: 100,
    });
  });
  it("lines up with either edge, the other way round from right to left", () => {
    const anchor = at(180, 200);
    assert.equal(place({ ...base, anchor, align: "start" }).left, 180);
    assert.equal(place({ ...base, anchor, align: "end" }).left, 20);
    assert.equal(place({ ...base, anchor, align: "start", rtl: true }).left, 20);
    assert.equal(place({ ...base, anchor: at(20, 200), side: "right", align: "end", rtl: true }).top, 140);
  });
  it("takes the other side only when that one has more room", () => {
    assert.equal(place({ ...base, anchor: at(180, 500) }).side, "top");
    assert.equal(place({ ...base, anchor: at(180, 500) }).top, 392);
    const tall = { width: 200, height: 1000 };
    assert.equal(place({ ...base, anchor: at(180, 100), size: tall }).side, "bottom");
    assert.equal(place({ ...base, anchor: at(20, 200), side: "left" }).side, "right");
  });
  it("goes below or above when there's no room on either side of its button", () => {
    assert.equal(place({ ...base, anchor: at(180, 200), side: "left" }).side, "bottom");
    assert.equal(place({ ...base, anchor: at(180, 540), side: "right" }).side, "top");
  });
  it("stays 8 px inside, still growing from its button", () => {
    const low = place({ ...base, anchor: at(0, 200) });
    assert.deepEqual([low.left, low.origin.x, low.arrow], [8, 12, 18]);
    const high = place({ ...base, anchor: at(360, 200) });
    assert.deepEqual([high.left, high.origin.x, high.arrow], [192, 188, 182]);
  });
  it("is no taller than its room", () => {
    const size = { width: 200, height: 1000 };
    const above = place({ ...base, size, anchor: at(180, 400) });
    assert.deepEqual([above.side, above.room, above.top], ["top", 384, 8]);
    const beside = place({ ...base, size, side: "right", anchor: at(20, 300) });
    assert.deepEqual([beside.room, beside.top], [584, 8]);
  });
  it("lies over its button when the window is hardly taller than that", () => {
    const low = { width: 400, height: 200 };
    const spot = place({ ...base, view: low, size: { width: 200, height: 300 }, anchor: at(180, 80) });
    assert.deepEqual([spot.room, spot.top], [160, 32]);
    const none = place({ ...base, view: { width: 400, height: 10 }, anchor: at(180, 0) });
    assert.equal(none.room, 0);
  });
});
