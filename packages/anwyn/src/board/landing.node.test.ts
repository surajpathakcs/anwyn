import assert from "node:assert/strict";
import { it } from "node:test";
import { find, landing, moved, remaining, step, topsOf, type Lane } from "./landing";

const lanes: Lane[] = [
  { left: 0, right: 200, origin: 100, tops: topsOf(8, [40, 80], 10) },
  { left: 220, right: 420, origin: 100, tops: topsOf(8, [], 10) },
];

it("lands in the column and place nearest the card's middle", () => {
  assert.deepEqual(topsOf(8, [40, 80], 10), [8, 58, 148]);
  assert.deepEqual(landing(lanes, 100, 128, 40), { column: 0, index: 0 });
  assert.deepEqual(landing(lanes, 100, 178, 40), { column: 0, index: 1 });
  assert.deepEqual(landing(lanes, 100, 900, 40), { column: 0, index: 2 });
  assert.deepEqual(landing(lanes, 214, 900, 40), { column: 1, index: 0 });
  assert.equal(landing([], 0, 0, 40), null);
});

const columns = [{ cards: ["a", "b"] }, { cards: ["c"] }, { cards: [] as string[] }];

it("finds, moves and steps", () => {
  assert.deepEqual(find(columns, "c", String), { column: 1, index: 0 });
  assert.equal(find(columns, "z", String), null);
  const next = moved(columns, { column: 0, index: 0 }, { column: 1, index: 1 });
  assert.deepEqual(
    next.map((column) => column.cards),
    [["b"], ["c", "a"], []],
  );
  assert.ok(next[2] === columns[2]);
  assert.deepEqual(moved(columns, { column: 0, index: 0 }, { column: 0, index: 1 })[0].cards, ["b", "a"]);
  assert.deepEqual(step(columns, { column: 0, index: 1 }, 1, 0), { column: 1, index: 1 });
  assert.deepEqual(step(columns, { column: 1, index: 0 }, 1, 0), { column: 2, index: 0 });
  assert.equal(step(columns, { column: 0, index: 1 }, 0, 1), null);
  assert.equal(step(columns, { column: 0, index: 0 }, -1, 0), null);
});

it("flies home and stays there", () => {
  assert.equal(remaining(100, 0, 0), 100);
  assert.ok(remaining(100, 0, 0.32) < 1);
  assert.ok(remaining(100, 2000, 0.03) > 100); // carries on the way it was thrown first
  assert.ok(Math.abs(remaining(100, 2000, 0.6)) < 0.1);
});
