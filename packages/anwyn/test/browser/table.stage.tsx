import type { ReactElement } from "react";
import { Table } from "../../dist/table.js";

const rows = ["Cara", "Ailsa", "Bram", "Dina"].map((guest, i) => ({ guest, nights: 4 - i }));

export function Stage({ long = false }: { long?: boolean }): ReactElement {
  return (
    <Table
      caption="Bookings"
      columns={[
        {
          id: "guest",
          header: "Guest",
          sortable: true,
          cell: (row: (typeof rows)[number]) =>
            long ? `${row.guest} ${"of the far northern islands ".repeat(4)}` : row.guest,
        },
        { id: "nights", header: "Nights", sortable: true, align: "end" },
      ]}
      rows={rows}
      keyOf={(row: (typeof rows)[number]) => row.guest}
      selectable
    />
  );
}
