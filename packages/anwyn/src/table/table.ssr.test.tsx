import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Table } from "./index";

it("Table on the server is a real table, already in order", () => {
  const html = renderToString(
    <Table
      caption="Bookings"
      columns={[{ id: "guest", header: "Guest", sortable: true }]}
      rows={[{ guest: "Bram" }, { guest: "Ailsa" }]}
      keyOf={(row) => row.guest}
      defaultSort={{ column: "guest", direction: "asc" }}
    />,
  );
  assert.match(html, /<caption>Bookings<\/caption>/);
  assert.match(html, /aria-sort="ascending"/);
  assert.ok(html.indexOf(">Ailsa<") < html.indexOf(">Bram<"));
});
