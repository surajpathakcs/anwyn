import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dropPlace, keyPlace, moved } from "./move";
import type { TreeItem } from "./types";

const items: TreeItem[] = [
  {
    id: "rooms",
    name: "rooms",
    items: [
      { id: "loft", name: "loft" },
      { id: "sea", name: "sea" },
    ],
  },
  { id: "photos", name: "photos", items: [] },
  { id: "home", name: "home" },
];
const shape = (list: readonly TreeItem[]): string =>
  list.map((one) => (one.items ? `${one.id}(${shape(one.items)})` : one.id)).join(" ");

describe("moved", () => {
  const go = (id: string, to: string | null, index: number): string | null => {
    const result = moved(items, id, { to, index });
    return result && shape(result.items);
  };

  it("moves inside one folder, into, out of and to the top", () => {
    assert.equal(go("loft", "rooms", 1), "rooms(sea loft) photos() home");
    assert.equal(go("home", "photos", 0), "rooms(loft sea) photos(home)");
    assert.equal(go("sea", null, 3), "rooms(loft) photos() home sea");
    assert.deepEqual(moved(items, "sea", { to: null, index: 0 })?.move, {
      item: "sea",
      from: "rooms",
      to: null,
      index: 0,
    });
    assert.equal(shape(items), "rooms(loft sea) photos() home");
  });

  it("refuses itself, its own insides, a file and no change", () => {
    assert.equal(go("rooms", "rooms", 0), null);
    const deep = [{ id: "a", name: "a", items: [{ id: "b", name: "b", items: [] }] }];
    assert.equal(moved(deep, "a", { to: "b", index: 0 }), null);
    assert.equal(go("loft", "home", 0), null);
    assert.equal(go("loft", "rooms", 0), null);
  });

  it("knows where the keys and a drop lead", () => {
    assert.deepEqual(keyPlace(items, "sea", "up"), { to: "rooms", index: 0 });
    assert.equal(keyPlace(items, "sea", "down"), null);
    assert.deepEqual(keyPlace(items, "sea", "out"), { to: null, index: 1 });
    assert.deepEqual(keyPlace(items, "photos", "in"), { to: "rooms", index: 2 });
    assert.deepEqual(dropPlace(items, "home", "rooms", "before", true), { to: null, index: 0 });
    assert.deepEqual(dropPlace(items, "home", "rooms", "after", true), { to: "rooms", index: 0 });
    assert.deepEqual(dropPlace(items, "rooms", "home", "after", false), { to: null, index: 2 });
    assert.deepEqual(dropPlace(items, "home", "photos", "into", false), { to: "photos", index: 0 });
    assert.equal(dropPlace(items, "rooms", "loft", "before", false), null);
  });
});
