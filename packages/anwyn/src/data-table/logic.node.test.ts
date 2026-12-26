import assert from "node:assert/strict";
import { test } from "node:test";
import { english, saidBy } from "./labels";
import type { DataTableColumn } from "./types";
import { choicesOf, findRows, indexOf, sortRows } from "./values";
import { piecesOf, spanAt } from "./window";

interface Stay {
  id: number;
  guest: string;
  room: string | null;
  total: number | null;
  day: string;
}
const stay = (id: number, guest: string, room: string | null, total: number | null, day: string): Stay => ({
  id,
  guest,
  room,
  total,
  day,
});
const rows = [
  stay(1, "Zoë", "Loft", 300, "2026-06-02"),
  stay(2, "adam", "Byre", null, "2026-06-10T09:00"),
  stay(3, "Bea 10", "Loft", 20, "2026-07-01"),
  stay(4, "Bea 9", null, 100, "2026-05-30"),
];
const columns: DataTableColumn<Stay>[] = ["guest", "room", "total", "day"].map((id) => ({ id, header: id }));
const ids = (list: readonly Stay[]): number[] => list.map(({ id }) => id);
const order = (column: string, direction: "asc" | "desc"): number[] =>
  ids(sortRows(rows, columns, { column, direction }, "en"));
const found = (search: string, filters = {}): number[] =>
  ids(findRows(rows, columns, { search, filters }, () => indexOf(rows, columns)));

test("words go by the alphabet, numbers by size, and nothing is last both ways", () => {
  assert.deepEqual(order("guest", "asc"), [2, 4, 3, 1]);
  assert.deepEqual(order("guest", "desc"), [1, 3, 4, 2]);
  assert.deepEqual(order("total", "asc"), [3, 4, 1, 2]);
  assert.deepEqual(order("total", "desc"), [1, 4, 3, 2]);
  // Two in the same room stay as they came, whichever way round.
  assert.deepEqual(order("room", "asc"), [2, 1, 3, 4]);
  assert.deepEqual(order("room", "desc"), [1, 3, 2, 4]);
  assert.deepEqual(order("gone", "asc"), [1, 2, 3, 4]);
});

test("a search finds every word anywhere in the row, without accents", () => {
  assert.deepEqual(found("zoe"), [1]);
  assert.deepEqual(found("loft BEA"), [3]);
  assert.deepEqual(found("  "), [1, 2, 3, 4]);
  assert.deepEqual(found("nobody"), []);
});

test("filters hold together, their ends included", () => {
  assert.deepEqual(found("", { room: { kind: "choice", values: ["Loft"] } }), [1, 3]);
  assert.deepEqual(found("", { total: { kind: "number", from: 20, to: 100 } }), [3, 4]);
  assert.deepEqual(found("", { day: { kind: "date", from: "2026-06-02", to: "2026-06-10" } }), [1, 2]);
  assert.deepEqual(
    found("", { guest: { kind: "text", text: "bea" }, room: { kind: "choice", values: ["Loft"] } }),
    [3],
  );
});

test("choices are what the rows hold, counted, or your own in your order", () => {
  assert.deepEqual(choicesOf(columns[1], rows, "en"), [
    { value: "Byre", label: "Byre", count: 1 },
    { value: "Loft", label: "Loft", count: 2 },
  ]);
  const own = { ...columns[1], options: [{ value: "Loft", label: "The loft" }, { value: "Hut" }] };
  assert.deepEqual(
    choicesOf(own, rows, "en").map(({ label, count }) => [label, count]),
    [
      ["The loft", 2],
      ["Hut", 0],
    ],
  );
  assert.equal(choicesOf(own, null, "en")[0].count, undefined);
});

test("a filter says what it does", () => {
  const say = (filter: Parameters<typeof saidBy>[0]): string => saidBy(filter, columns[0], english, "en-US");
  assert.equal(say({ kind: "number", from: 1000 }), "from 1,000");
  assert.equal(say({ kind: "date", from: "2026-06-02", to: "2026-06-10" }), "Jun 2, 2026 to Jun 10, 2026");
  assert.equal(say({ kind: "choice", values: ["a", "b", "c"] }), "a and 2 more");
});

test("the drawn rows cover what's seen, and with the gaps they make up the whole list", () => {
  const count = 100_000;
  for (const top of [0, 47, 5000, 4_799_500, 9e9]) {
    const span = spanAt(Math.min(top, count * 48 - 500), 500, 48, count);
    const seen = Math.min(top, count * 48 - 500) / 48;
    assert.ok(span.from <= seen && span.to >= Math.min(count, seen + 500 / 48), `${top}`);
    assert.ok(span.to - span.from <= 45);
    for (const kept of [null, 0, 50_000, count - 1]) {
      const pieces = piecesOf(span, count, kept);
      assert.equal(
        pieces.reduce((sum, piece) => sum + ("gap" in piece ? piece.gap : 1), 0),
        count,
      );
      if (kept !== null) assert.ok(pieces.some((piece) => "row" in piece && piece.row === kept));
    }
  }
  assert.deepEqual(piecesOf(spanAt(0, 500, 48, 0), 0, 3), []);
});

test("a hundred thousand rows are ordered and searched without a long wait", () => {
  const many = Array.from({ length: 100_000 }, (_, i) =>
    stay(i, `Guest ${(i * 7919) % 100_000}`, i % 3 ? "Loft" : "Byre", (i * 31) % 997, "2026-06-02"),
  );
  const time = (run: () => void): number => {
    const from = performance.now();
    run();
    return performance.now() - from;
  };
  let index: ReturnType<typeof indexOf<Stay>> | undefined;
  const spent = {
    words: time(() => sortRows(many, columns, { column: "guest", direction: "asc" }, "en")),
    numbers: time(() => sortRows(many, columns, { column: "total", direction: "asc" }, "en")),
    index: time(() => (index = indexOf(many, columns))),
    search: time(() => findRows(many, columns, { search: "guest 77 loft", filters: {} }, () => index ?? new Map())),
  };
  assert.ok(Math.max(...Object.values(spent)) < 5000, JSON.stringify(spent));
});
