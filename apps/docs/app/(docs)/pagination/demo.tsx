"use client";

import { useState, type ReactElement } from "react";
import { Pagination } from "anwyn/pagination";
import "anwyn/pagination.css";

const names = ["Morag", "Jonas", "Priya", "Tom", "Elin", "Marco", "Aiko", "Fergus", "Claire", "Sam", "Ines"];
const families = ["Sinclair", "Weber", "Nair", "Ashworth", "Haugen", "Bellini", "Tanaka", "MacLeod", "Dubois"];
const rooms = ["Loft", "Harbour", "Garden", "Byre"];
const months = ["May", "June", "July", "August", "September"];

const PER_PAGE = 5;
const PAGES = 40;

/** Two hundred guests, the same ones each time. */
const guests = Array.from({ length: PAGES * PER_PAGE }, (_, i) => ({
  name: `${names[i % names.length]} ${families[(i * 4 + Math.floor(i / 9)) % families.length]}`,
  room: rooms[(i * 3 + Math.floor(i / 7)) % rooms.length],
  stay: `${((i * 5) % 28) + 1} ${months[Math.floor((i / (PAGES * PER_PAGE)) * months.length)]}`,
}));

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** A guest book on a slow line. Page 13 was lost in the flood. */
export function PaginationDemo(): ReactElement {
  const [page, setPage] = useState(1);
  const [lost, setLost] = useState(false);
  const load = async (to: number): Promise<void> => {
    setLost(false);
    await wait(650);
    if (to === 13) {
      setLost(true);
      throw new Error("Page 13 is missing");
    }
    setPage(to);
  };
  const first = (page - 1) * PER_PAGE;

  return (
    <div className="mt-12 rounded-2xl border border-rule p-5 sm:p-7">
      <ul>
        {guests.slice(first, first + PER_PAGE).map((guest, i) => (
          <li
            key={first + i}
            className="grid min-h-12 grid-cols-[1fr_auto] items-center gap-4 border-b border-rule sm:grid-cols-[1fr_7rem_7rem]"
          >
            <span>{guest.name}</span>
            <span className="hidden text-muted sm:block">{guest.room}</span>
            <span className="text-right tabular-nums text-muted">{guest.stay}</span>
          </li>
        ))}
      </ul>
      <Pagination className="mt-5" label="Guests" pages={PAGES} page={page} onPageChange={load} />
      <p className="mt-3 min-h-6 text-center text-sm text-muted">
        {lost ? "Page 13 of the guest book was lost in the flood." : "Page 13 won't come. The rest take a moment."}
      </p>
    </div>
  );
}

export function RowDemo(): ReactElement {
  return (
    <div className="mt-6 flex items-center justify-between gap-6">
      <p className="text-muted">Photos</p>
      <Pagination label="Photos" pages={6} defaultPage={2} />
    </div>
  );
}

export function CompactDemo(): ReactElement {
  return <Pagination className="mt-6" label="Letters" pages={120} defaultPage={3} compact />;
}
