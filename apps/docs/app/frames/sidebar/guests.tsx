import { Table, type TableColumn } from "anwyn/table";
import "anwyn/table.css";
import { roomName, stays, type Stay } from "./data";

const columns: TableColumn<Stay>[] = [
  { id: "guest", header: "Guest", sortable: true },
  { id: "from", header: "From", sortable: true },
  { id: "room", header: "Room", value: (s) => roomName(s.room), cell: (s) => roomName(s.room), sortable: true },
  { id: "arrives", header: "Arrives", cell: (s) => `${s.arrives} Jun`, sortable: true },
  { id: "visits", header: "Visits", align: "end", sortable: true },
];

export function Guests() {
  return (
    <>
      <p className="mt-2 mb-8 text-muted">Everyone staying or due this week.</p>
      <Table
        caption="Guests this week"
        className="tabular-nums"
        columns={columns}
        rows={stays}
        keyOf={(s) => s.guest}
      />
    </>
  );
}
