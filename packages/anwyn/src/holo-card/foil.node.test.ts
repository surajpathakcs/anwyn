import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { foil } from "./foil";

describe("foil", () => {
  it("spreads the colours over 25% and repeats the first at the end", () => {
    assert.equal(foil(["red", "blue"]), "repeating-linear-gradient(115deg, red 0.00%, blue 12.50%, red 25%)");
  });
});
