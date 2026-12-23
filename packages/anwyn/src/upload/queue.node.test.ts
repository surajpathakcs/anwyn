import assert from "node:assert/strict";
import { it } from "node:test";
import { nextUp } from "./queue";

it("starts three at once, in order", () => {
  const items = ["uploading", "done", "waiting", "waiting", "waiting"].map((status, i) => ({ id: String(i), status }));
  assert.deepEqual(nextUp(items), ["2", "3"]);
  assert.deepEqual(nextUp(items, 1), []);
});
