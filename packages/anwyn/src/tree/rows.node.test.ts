import assert from "node:assert/strict";
import { it } from "node:test";
import { cut, kindOf } from "./kinds";
import { pathTo, showing, step } from "./rows";
import type { TreeItem } from "./types";

const items: TreeItem[] = [
  { id: "a", name: "a", items: [{ id: "b", name: "b", items: [{ id: "c", name: "c" }] }] },
  { id: "d", name: "d" },
];

it("shows what is open, and steps through it both ways round", () => {
  const open = new Set(["a"]);
  const rows = showing(items, open);
  assert.deepEqual(
    rows.map((row) => row.item.id),
    ["a", "b", "d"],
  );
  assert.deepEqual(step("ArrowRight", rows, 0, open, false), { focus: "b" });
  assert.deepEqual(step("ArrowRight", rows, 1, open, false), { open: ["b"] });
  assert.deepEqual(step("ArrowLeft", rows, 1, open, true), { open: ["b"] });
  assert.deepEqual(step("ArrowLeft", rows, 1, open, false), { focus: "a" });
  assert.deepEqual(step("ArrowLeft", rows, 0, open, false), { close: "a" });
  assert.deepEqual(step("End", rows, 0, open, false), { focus: "d" });
  assert.deepEqual(pathTo(items, "c"), ["a", "b"]);
});

it("knows a file by its ending and cuts a long name before it", () => {
  assert.deepEqual(["a.TSX", "a.md", "a.jpg", "a.json", ".env"].map(kindOf), ["code", "text", "image", "data", "file"]);
  assert.deepEqual(cut("short.txt"), ["short.txt", ""]);
  assert.deepEqual(cut("a-very-long-name-of-a-room.jpg"), ["a-very-long-name-of-a-", "room.jpg"]);
});
