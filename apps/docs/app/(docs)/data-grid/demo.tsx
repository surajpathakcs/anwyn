"use client";

import { useState } from "react";
import { DataGrid, type GridColumn } from "anwyn/data-grid";
import "anwyn/data-grid.css";
import { COLUMNS, ROOMS, save, withChanges } from "./rates";

export function DataGridDemo() {
  const [rooms, setRooms] = useState(ROOMS);
  return (
    <div className="mt-12">
      <DataGrid
        label="Rates by room and month"
        locale="en-GB"
        columns={COLUMNS}
        rows={rooms}
        keyOf={(room) => room.id}
        onChange={async (changes) => {
          await save(changes);
          setRooms((now) => withChanges(now, changes));
        }}
      />
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-sm text-muted">
        <p>A pretend server takes a second to save, and won&apos;t have the bothy changed.</p>
        <button
          type="button"
          className="cursor-pointer text-foreground underline decoration-rule underline-offset-4"
          onClick={() => setRooms((now) => now.map((room) => ({ ...room, July: (room.July ?? 0) + 5 })))}
        >
          Someone else puts July up by £5
        </button>
      </div>
    </div>
  );
}

interface Night {
  id: number;
  room: string;
  guests: number;
  rate: number;
  paid: boolean;
}
const NIGHTS: Night[] = Array.from({ length: 50_000 }, (_, i) => ({
  id: i + 1,
  room: ROOMS[(i * 5) % ROOMS.length].id,
  guests: 1 + ((i * 7) % 4),
  rate: 80 + ((i * 13) % 12) * 5,
  paid: i % 3 !== 0,
}));
const NIGHT: GridColumn<Night>[] = [
  { id: "id", header: "Night", kind: "number", editable: false, width: 96 },
  { id: "room", header: "Room" },
  { id: "guests", header: "Guests", kind: "number" },
  { id: "rate", header: "Rate", kind: "number" },
  { id: "paid", header: "Paid", kind: "check" },
];

export function ManyRows() {
  const [nights, setNights] = useState(NIGHTS);
  return (
    <DataGrid
      className="my-6"
      style={{ maxHeight: "22em" }}
      label="Fifty thousand nights"
      locale="en-GB"
      columns={NIGHT}
      rows={nights}
      keyOf={(night) => String(night.id)}
      onChange={(changes) => {
        const by = new Map<number, Partial<Night>>();
        for (const { key, column, to } of changes) by.set(Number(key), { ...by.get(Number(key)), [column]: to });
        setNights((now) => now.map((night) => (by.has(night.id) ? { ...night, ...by.get(night.id) } : night)));
      }}
    />
  );
}
