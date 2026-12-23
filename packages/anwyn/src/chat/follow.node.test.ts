import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { follows } from "./follow";

describe("chat follow", () => {
  it("lets go on the first step up and takes hold again at the end", () => {
    assert.equal(follows(true, 90, 100, 10), false);
    assert.equal(follows(false, 95, 90, 100), false);
    assert.equal(follows(false, 180, 95, 12), true);
  });

  it("holds on while the end moves away underneath", () => {
    assert.equal(follows(true, 100, 100, 200), true);
  });
});
