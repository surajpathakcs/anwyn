"use client";

import { useState, type ReactElement } from "react";
import { Table, type TableColumn } from "anwyn/table";
import "anwyn/table.css";

interface Booking {
  guest: string;
  room: string;
  nights: number;
  arrival: number;
  total: number;
  paid: boolean;
}

const booking = (guest: string, room: string, arrival: number, nights: number, rate: number, paid = true): Booking => ({
  guest,
  room,
  arrival,
  nights,
  total: nights * rate,
  paid,
});

const bookings: Booking[] = [
  booking("Morag Sinclair", "Loft", 2, 3, 145),
  booking("Jonas Weber", "Harbour", 3, 2, 165),
  booking("Priya Nair", "Garden", 5, 4, 120),
  booking("Tom Ashworth", "Byre", 7, 1, 110, false),
  booking("Elin Haugen", "Harbour", 9, 5, 165),
  booking("Marco Bellini", "Loft", 11, 2, 145, false),
  booking("Aiko Tanaka", "Garden", 13, 3, 120),
  booking("Fergus MacLeod", "Byre", 15, 2, 110),
  booking("Claire Dubois", "Harbour", 18, 3, 165, false),
  booking("Sam Okafor", "Loft", 20, 4, 145),
  booking("Ines Carvalho", "Garden", 23, 2, 120),
  booking("Rhona Beaton", "Byre", 27, 3, 110, false),
];

const columns: TableColumn<Booking>[] = [
  { id: "guest", header: "Guest", sortable: true },
  { id: "room", header: "Room", sortable: true },
  { id: "nights", header: "Nights", sortable: true, align: "end" },
  { id: "arrival", header: "Arrival", sortable: true, cell: (b) => `${b.arrival} June` },
  { id: "total", header: "Total", sortable: true, align: "end", cell: (b) => `£${b.total}` },
  {
    id: "paid",
    header: "Paid",
    sortable: true,
    value: (b) => (b.paid ? "Paid" : "Due"),
    cell: (b) => <span style={b.paid ? undefined : { fontWeight: 600 }}>{b.paid ? "Paid" : "Due"}</span>,
  },
];

export function TableDemo(): ReactElement {
  const [rows, setRows] = useState(bookings);
  return (
    <Table
      caption="June at the guest house"
      columns={columns}
      rows={rows}
      keyOf={(b) => b.guest}
      selectable
      actions={(chosen, clear) => (
        <button
          type="button"
          className="min-h-11 rounded-full border border-rule px-4"
          onClick={() => {
            const names = new Set(chosen.map((b) => b.guest));
            setRows(rows.map((b) => (names.has(b.guest) ? { ...b, paid: true } : b)));
            clear();
          }}
        >
          Mark as paid
        </button>
      )}
    />
  );
}
