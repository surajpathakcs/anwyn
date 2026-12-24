import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openingFor, placeCard, radiusFor, type Box } from "./place";

const view = { width: 1000, height: 700 };
const card = { width: 320, height: 180 };
const box = (left: number, top: number, width = 100, height = 40): Box => ({ left, top, width, height });

describe("the opening", () => {
  it("is 8 px bigger than the thing, or a point in the middle", () => {
    assert.deepEqual(openingFor(box(100, 100), view), box(92, 92, 116, 56));
    assert.deepEqual(openingFor(null, view), box(500, 350, 0, 0));
  });

  it("has the thing's radius and 8", () => {
    assert.equal(radiusFor("12px", box(0, 0)), 20);
    assert.equal(radiusFor("50%", box(0, 0)), 28);
    assert.equal(radiusFor("9999px", box(0, 0)), 28);
    assert.equal(radiusFor("", box(0, 0)), 8);
  });
});

describe("placing the card", () => {
  it("goes under the thing, or over it, or beside it", () => {
    assert.deepEqual(placeCard(box(400, 100), card, view), { x: 290, y: 152, side: "bottom" });
    assert.equal(placeCard(box(400, 600), card, view).side, "top");
    assert.equal(placeCard(box(100, 100, 100, 500), card, view).side, "right");
    assert.equal(placeCard(box(800, 100, 100, 500), card, view).side, "left");
    assert.equal(placeCard(box(450, 100, 100, 500), card, view, undefined, true).side, "left");
  });

  it("takes the side asked for when there's room", () => {
    assert.equal(placeCard(box(400, 300), card, view, "right").side, "right");
    assert.equal(placeCard(box(900, 300), card, view, "right").side, "bottom");
  });

  it("goes to the lower edge on a phone, or the upper to keep off the thing", () => {
    const phone = { width: 360, height: 640 };
    assert.deepEqual(placeCard(box(20, 100), card, phone), { x: 20, y: 448, side: "edge" });
    assert.equal(placeCard(box(20, 560), card, phone).y, 12);
  });

  it("is whole in the window wherever the thing is", () => {
    for (let x = -200; x <= 1100; x += 130)
      for (let y = -200; y <= 800; y += 100) {
        const at = placeCard(box(x, y, 300, 300), card, view);
        assert.ok(at.x >= 12 && at.x + card.width <= view.width - 12, `${x},${y}`);
        assert.ok(at.y >= 12 && at.y + card.height <= view.height - 12, `${x},${y}`);
      }
  });
});
