import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextSort, sortRows } from "./sort";

interface Row {
  id: string;
  n: number | null;
}
const rows: Row[] = [
  { id: "Room 10", n: 2 },
  { id: "Room 2", n: null },
  { id: "room 1", n: 2 },
  { id: "Room 3", n: 1 },
];
const columns = [
  { id: "id", header: "Room" },
  { id: "n", header: "Nights" },
];
const by = (column: string, direction: "asc" | "desc"): string[] =>
  sortRows(rows, columns, { column, direction }).map((row) => row.id);

describe("sortRows", () => {
  it("reads numbers inside words", () => {
    assert.deepEqual(by("id", "asc"), ["room 1", "Room 2", "Room 3", "Room 10"]);
  });

  it("keeps nothing last both ways, and equals in the order they came", () => {
    assert.deepEqual(by("n", "asc"), ["Room 3", "Room 10", "room 1", "Room 2"]);
    assert.deepEqual(by("n", "desc"), ["Room 10", "room 1", "Room 3", "Room 2"]);
  });

  it("leaves the rows alone without a sort", () => {
    assert.ok(sortRows(rows, columns, null) === rows);
  });

  it("goes up, down, then back", () => {
    const up = nextSort(null, "n");
    const down = nextSort(up, "n");
    assert.deepEqual([up?.direction, down?.direction, nextSort(down, "n")], ["asc", "desc", null]);
  });
});
