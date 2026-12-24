import assert from "node:assert/strict";
import { it } from "node:test";
import { linesOf, MOST } from "./lines";

it("makes a card of each line with something on it, up to the limit", () => {
  assert.deepEqual(linesOf(" Gate \r\n\n  \nGutter\rBeds"), ["Gate", "Gutter", "Beds"]);
  assert.deepEqual(linesOf(" \n "), []);
  assert.equal(linesOf("a\n".repeat(60)).length, MOST);
});
