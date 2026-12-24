import assert from "node:assert/strict";
import { it } from "node:test";
import { spreadIn } from "./spread";

it("a row spreads towards its end, then back, then less", () => {
  assert.deepEqual(spreadIn(4, 10, 100, 100), { step: 10, back: 0 });
  assert.deepEqual(spreadIn(4, 10, 100, 25), { step: 10, back: 15 });
  assert.deepEqual(spreadIn(4, 10, 10, 10), { step: 5, back: 10 });
  assert.deepEqual(spreadIn(4, 10, 0, -30), { step: 0, back: 0 });
});
it("comes back from over the edge if it can", () => {
  assert.deepEqual(spreadIn(4, 10, 100, -20), { step: 10, back: 60 });
});
it("has nothing to spread with one face", () => {
  assert.deepEqual(spreadIn(0, 10, 0, 0), { step: 10, back: 0 });
});
