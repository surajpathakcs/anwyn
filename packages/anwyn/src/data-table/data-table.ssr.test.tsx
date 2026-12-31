import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { DataTable } from "./index";

const columns = [{ id: "guest", header: "Guest" }];
const keyOf = (row: { guest: string }): string => row.guest;
const never = (): Promise<never> => new Promise<never>(() => undefined);

it("DataTable on the server is a real table, in order, with only the rows that are seen", () => {
  const rows = Array.from({ length: 5000 }, (_, i) => ({ guest: `Guest ${5000 - i}` }));
  const table = (
    <DataTable
      caption="Guests"
      columns={columns}
      rows={rows}
      keyOf={keyOf}
      defaultView={{ sort: { column: "guest", direction: "asc" } }}
    />
  );
  const html = renderToString(table);
  assert.match(html, /<caption[^>]*>Guests<\/caption>/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /aria-rowcount="5001"/);
  assert.ok(html.indexOf(">Guest 1<") > 0 && html.indexOf(">Guest 1<") < html.indexOf(">Guest 2<"));
  assert.ok((html.match(/data-key/g) ?? []).length < 60);
  assert.equal(renderToString(table), html);
});

it("arrives with the first rows from the server, or with places for them", () => {
  const first = { rows: [{ guest: "Morag" }], total: 300 };
  const html = renderToString(<DataTable caption="G" columns={columns} keyOf={keyOf} load={never} first={first} />);
  assert.match(html, />Morag</);
  assert.match(html, /300 rows/);
  assert.match(
    renderToString(<DataTable caption="G" columns={columns} keyOf={keyOf} load={never} />),
    /data-table-blank/,
  );
});
