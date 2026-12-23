import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { search, step } from "./keys";
import type { MenuItem } from "./types";

const items: MenuItem[] = [
  { id: "a", label: "Rename" },
  { type: "separator" },
  { id: "b", label: "Move", disabled: true },
  { id: "c", label: "Delete" },
];

describe("menu keys", () => {
  it("steps over what can't be chosen, and goes round", () => {
    assert.equal(step(items, 0, 1), 3);
    assert.equal(step(items, 3, 1), 0);
    assert.equal(step(items, null, -1), 3);
  });
  it("finds a row by typing, and leaves a lone space alone", () => {
    assert.equal(search(items, { text: "", time: 0 }, "d", 1000, 0)?.row, 3);
    assert.equal(search(items, { text: "", time: 0 }, " ", 1000, 0), null);
  });
});
