import type { ReactElement } from "react";
import { Table } from "../../dist/table.js";

const rows = ["Cara", "Ailsa", "Bram", "Dina"].map((guest, i) => ({ guest, nights: 4 - i }));

export function Stage(): ReactElement {
  return (
    <Table
      caption="Bookings"
      columns={[
        { id: "guest", header: "Guest", sortable: true },
        { id: "nights", header: "Nights", sortable: true, align: "end" },
      ]}
      rows={rows}
      keyOf={(row: (typeof rows)[number]) => row.guest}
      selectable
    />
  );
}
