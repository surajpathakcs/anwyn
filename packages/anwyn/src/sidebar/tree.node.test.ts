import assert from "node:assert/strict";
import { it } from "node:test";
import { currentFolders, findTop, initial, isFolder } from "./tree";

const groups = [
  { items: [{ id: "a", label: "Today", current: true }] },
  {
    items: [
      { id: "b", label: "Bookings", items: [{ id: "c", label: "Arrivals", current: true }] },
      { id: "d", label: "Rooms", items: [] },
    ],
  },
];

it("finds the folders that hold the current page", () => {
  assert.deepEqual(currentFolders(groups), ["b"]);
});

it("finds top entries only, and an empty folder is no folder", () => {
  assert.equal(findTop(groups, "c"), undefined);
  const rooms = findTop(groups, "d");
  assert.ok(rooms && !isFolder(rooms));
});

it("takes a whole first letter", () => {
  assert.equal(initial("  éclair"), "É");
  assert.equal(initial("𝒜b"), "𝒜");
  assert.equal(initial(""), "");
});
