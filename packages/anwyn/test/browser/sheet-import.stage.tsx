import { useState, type ReactElement } from "react";
import { SheetImport, type SheetColumn, type SheetRow } from "../../dist/sheet-import.js";

const columns: SheetColumn[] = [
  { id: "name", name: "Name", required: true },
  { id: "email", name: "Email", kind: "email", required: true },
  { id: "arrives", name: "Arrives", kind: "date", also: ["Arrival date"] },
  { id: "nights", name: "Nights", kind: "number" },
  { id: "room", name: "Room", kind: "choice", options: ["Loft", "Shore Room"] },
  { id: "paid", name: "Paid", kind: "yes-no" },
];

export function Stage(): ReactElement {
  const [rows, setRows] = useState<SheetRow[]>([]);
  return (
    <div>
      <SheetImport
        label="Import guests"
        columns={columns}
        onImport={(given) => {
          setRows(given);
          return Promise.resolve();
        }}
      />
      <output>{JSON.stringify(rows)}</output>
    </div>
  );
}
