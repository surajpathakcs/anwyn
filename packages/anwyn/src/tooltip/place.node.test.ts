import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { place } from "./place";

const view = { width: 400, height: 600 };
const size = { width: 100, height: 30 };
const at = (left: number, top: number) => ({ left, top, width: 40, height: 40 });

describe("placing a tooltip", () => {
  it("centres it on its side, arrow in the middle", () => {
    assert.deepEqual(place({ view, size, anchor: at(180, 300), side: "top", gap: 8 }), {
      left: 150,
      top: 262,
      side: "top",
      arrow: 50,
    });
    assert.deepEqual(place({ view, size, anchor: at(180, 300), side: "right", gap: 8 }), {
      left: 228,
      top: 305,
      side: "right",
      arrow: 15,
    });
  });
  it("flips when there's no room", () => {
    assert.equal(place({ view, size, anchor: at(180, 10), side: "top", gap: 8 }).side, "bottom");
    assert.equal(place({ view, size, anchor: at(350, 300), side: "right", gap: 8 }).side, "left");
  });
  it("stays 8px inside, with the arrow still on the element", () => {
    const low = place({ view, size, anchor: at(0, 300), side: "top", gap: 8 });
    assert.deepEqual([low.left, low.arrow], [8, 12]);
    const high = place({ view, size, anchor: at(360, 300), side: "top", gap: 8 });
    assert.deepEqual([high.left, high.arrow], [292, 88]);
  });
});
