"use client";

import { useState, type ReactNode } from "react";
import { Filters, matches, toSearchParams, type Filter, type FilterField } from "anwyn/filters";
import "anwyn/filters.css";

const icon = (d: string): ReactNode => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

const rooms = [
  { value: "loft", label: "Loft", count: 3 },
  { value: "garden", label: "Garden", count: 3 },
  { value: "harbour", label: "Harbour", count: 2 },
  { value: "bothy", label: "Bothy", count: 2 },
];

const regions = ["Edinburgh", "Glasgow", "Oban", "Inverness", "Stornoway", "Bergen", "Dublin", "Newcastle"];

/** Stands in for a server: it takes its time. */
function findTown(query: string, signal: AbortSignal): Promise<{ value: string; label: string }[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        resolve(
          regions
            .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
            .map((label) => ({ value: label.toLowerCase(), label })),
        ),
      600,
    );
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("not wanted any more"));
    });
  });
}

const fields: FilterField[] = [
  {
    id: "room",
    label: "Room",
    kind: "choice",
    options: rooms,
    icon: icon("M2 13V4M2 10.5h12M14 13V9a2 2 0 0 0-2-2H7v3.5M4.75 8.25h.01"),
  },
  {
    id: "guest",
    label: "Guest",
    kind: "text",
    icon: icon("M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 13.5a5 5 0 0 1 10 0"),
  },
  {
    id: "arrives",
    label: "Arrives",
    kind: "date",
    icon: icon(
      "M3 5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 13 5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 12ZM3 7h10M6 2.5v2M10 2.5v2",
    ),
  },
  {
    id: "price",
    label: "Price",
    kind: "number",
    unit: "£",
    icon: icon("M11 5a2.5 2.5 0 0 0-5 .5c0 2.5.5 5-1.5 7.5H11M4.5 8.5h4.5"),
  },
  {
    id: "from",
    label: "Comes from",
    kind: "choice",
    options: findTown,
    icon: icon("M8 14s4.5-4 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10 8 14 8 14ZM8 7.5h.01"),
  },
  { id: "paid", label: "Paid", kind: "yes", icon: icon("m3.5 8.5 3 3 6-7") },
];

const bookings = [
  { guest: "Morag Sinclair", room: "loft", arrives: "2027-01-08", price: 176, from: "oban", paid: true },
  { guest: "Jonas Berg", room: "harbour", arrives: "2027-01-09", price: 264, from: "bergen", paid: false },
  { guest: "Aoife Byrne", room: "garden", arrives: "2027-01-12", price: 224, from: "dublin", paid: true },
  { guest: "Calum Nicolson", room: "bothy", arrives: "2027-01-15", price: 96, from: "stornoway", paid: true },
  { guest: "Hana Kimura", room: "loft", arrives: "2027-01-22", price: 352, from: "edinburgh", paid: false },
  { guest: "Tom and Priya Shah", room: "garden", arrives: "2027-01-23", price: 336, from: "glasgow", paid: true },
  { guest: "Elsie Moran", room: "bothy", arrives: "2027-02-02", price: 144, from: "inverness", paid: false },
  { guest: "Una MacLeod", room: "harbour", arrives: "2027-02-05", price: 132, from: "stornoway", paid: true },
  { guest: "Peter Hall", room: "garden", arrives: "2027-02-13", price: 224, from: "newcastle", paid: true },
  { guest: "Ingrid Dahl", room: "loft", arrives: "2027-02-19", price: 528, from: "bergen", paid: true },
];
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const start: Filter[] = [{ id: "room-1", field: "room", is: "is", value: ["loft", "garden"] }];

export function FiltersDemo() {
  const [filters, setFilters] = useState(start);
  const found = bookings.filter((booking) => matches(booking, filters));
  const address = toSearchParams(filters).toString();
  return (
    <div className="border-rule mt-12 rounded-3xl border p-4 sm:p-7">
      <Filters search fields={fields} value={filters} onValueChange={setFilters} />
      <ul className="border-rule mt-5 min-h-[36.5rem] border-t sm:min-h-[35rem]">
        {found.map(({ guest, room, arrives, price, paid }) => (
          <li key={guest} className="border-rule flex min-h-14 items-center gap-4 border-b py-2 text-[15px]">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{guest}</span>
              <span className="text-muted block text-[13px]">{rooms.find(({ value }) => value === room)?.label}</span>
            </span>
            <span className="text-muted tabular-nums">{day.format(new Date(arrives))}</span>
            <span className="w-20 text-end tabular-nums">
              £{price}
              {paid ? null : <span className="text-muted block text-[13px]">to pay</span>}
            </span>
          </li>
        ))}
        {found.length === 0 ? <li className="text-muted py-8 text-center">No booking is like that.</li> : null}
      </ul>
      <p className="text-muted mt-4 font-mono text-[13px] wrap-anywhere">/bookings{address ? `?${address}` : ""}</p>
    </div>
  );
}
