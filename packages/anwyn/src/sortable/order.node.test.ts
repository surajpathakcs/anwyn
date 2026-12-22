import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aside, inserted, landing, moved } from "./order";

const slots = [0, 50, 100, 150].map((top) => ({ top, height: 40 }));

describe("order", () => {
  it("moves and inserts", () => {
    assert.deepEqual(moved(["a", "b", "c", "d"], 0, 2), ["b", "c", "a", "d"]);
    assert.deepEqual(moved(["a", "b", "c", "d"], 3, 0), ["d", "a", "b", "c"]);
    assert.deepEqual(inserted(["a", "b"], 1, "x"), ["a", "x", "b"]);
    assert.deepEqual(inserted([], 4, "x"), ["x"]);
  });
  it("lands past the middles it has crossed", () => {
    assert.equal(landing(slots, 1, 0), 1);
    assert.equal(landing(slots, 1, 29), 1);
    assert.equal(landing(slots, 1, 31), 2);
    assert.equal(landing(slots, 1, 999), 3);
    assert.equal(landing(slots, 1, -29), 1);
    assert.equal(landing(slots, 1, -31), 0);
    assert.equal(landing(slots, 3, -999), 0);
  });
  it("makes room on the way", () => {
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => aside(slots, i, 0, 2)),
      [0, -50, -50, 0],
    );
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => aside(slots, i, 3, 1)),
      [0, 50, 50, 0],
    );
  });
});
