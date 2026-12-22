import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BUD, createLife } from "./life";
import { PETALS } from "./petals";

const make = (still = false) => {
  const gone = new Uint8Array(PETALS);
  const fallAt = new Float32Array(PETALS).fill(-1);
  return { gone, fallAt, life: createLife(gone, fallAt, still) };
};

describe("life", () => {
  it("starts as a bud and is in full bloom 4.8s after 0.9s", () => {
    const { life } = make(true);
    assert.equal(life.pose(0).open, BUD.open);
    assert.equal(life.pose(0).size, BUD.size);
    assert.equal(life.pose(60).open, 1);
    assert.ok(Math.abs(life.pose(60).size - 0.88) < 1e-12);
  });
  it("lets the petals go between 0.45s and 3.05s after a click", () => {
    const { life, fallAt } = make();
    life.wither(10);
    assert.ok(fallAt[0] >= 10.45 && fallAt[0] < 10.96);
    assert.ok(fallAt[PETALS - 1] >= 12.54 && fallAt[PETALS - 1] < 13.06);
    assert.equal(life.pose(13.2).wilt, 1);
  });
  it("puts the petals back when the new bud rises, then blooms again", () => {
    const { life, gone, fallAt } = make();
    life.wither(10);
    gone.fill(1);
    assert.equal(life.pose(13.3).curl, 0);
    assert.ok(gone.every((g) => g === 0));
    assert.ok(fallAt.every((t) => t === -1));
    assert.equal(life.pose(15).wilt, 0);
    assert.ok(life.pose(15).open < 0.3);
  });
});
