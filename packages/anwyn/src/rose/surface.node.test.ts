import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fillNormals, surface } from "./surface";

describe("surface", () => {
  it("a flat grid in x, y faces z", () => {
    const s = surface(9, 1);
    for (let k = 0; k < 9; k++) {
      s.x[k] = k % 3;
      s.y[k] = Math.floor(k / 3);
    }
    fillNormals(s, 3, 3);
    assert.equal(s.n, 9);
    assert.deepEqual([...s.ao], new Array(9).fill(1));
    assert.deepEqual([...s.nz], new Array(9).fill(1));
    assert.deepEqual([...s.nx], new Array(9).fill(0));
  });
});
