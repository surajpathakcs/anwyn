import assert from "node:assert/strict";
import { it } from "node:test";
import { step } from "./keys";

it("steps by one, by ten and to the ends, and stays between them", () => {
  assert.deepEqual(
    [
      step("ArrowRight", false, 5, 100),
      step("ArrowDown", false, 5, 100),
      step("ArrowUp", true, 5, 100),
      step("ArrowLeft", true, 5, 100),
      step("PageUp", true, 355, 360),
      step("Home", false, 5, 100),
      step("End", false, 5, 360),
      step("Tab", false, 5, 100),
    ],
    [6, 4, 15, 0, 360, 0, 360, null],
  );
});
