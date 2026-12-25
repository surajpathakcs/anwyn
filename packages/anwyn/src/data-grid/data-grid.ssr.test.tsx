import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { DataGrid, type GridColumn } from "./index";

interface Room {
  id: string;
  may: number;
  from: string;
}
const columns: GridColumn<Room>[] = [
  { id: "id", header: "Room" },
  { id: "may", header: "May", kind: "number" },
  { id: "from", header: "Open from", kind: "date" },
];
const rooms = (count: number): Room[] =>
  Array.from({ length: count }, (_, i) => ({ id: `Room ${i}`, may: 1200, from: "2026-05-01" }));

describe("DataGrid on the server", () => {
  it("draws the first rows, the same each time", () => {
    const draw = (): string =>
      renderToString(<DataGrid label="Rates" locale="en-GB" columns={columns} rows={rooms(500)} keyOf={(r) => r.id} />);
    const html = draw();
    assert.equal(html, draw());
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.match(html, /role="grid" aria-label="Rates"/);
    assert.match(html, /aria-rowcount="501"/);
    assert.match(html, /1,200/);
    assert.match(html, /1 May 2026/);
    assert.equal(html.match(/data-row=/g)?.length, 24);
    assert.equal(html.match(/data-focus/g)?.length, 1);
  });

  it("has a header and a word with no rows, and stands with no columns", () => {
    const html = renderToString(<DataGrid label="Rates" columns={columns} rows={[]} keyOf={(r) => r.id} />);
    assert.match(html, /Nothing here yet/);
    assert.match(html, /Open from/);
    assert.match(
      renderToString(<DataGrid label="x" columns={[]} rows={rooms(2)} keyOf={(r) => r.id} />),
      /role="grid"/,
    );
  });
});
