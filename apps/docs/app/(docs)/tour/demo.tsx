"use client";

import { useState } from "react";
import { Tour, type TourStep } from "anwyn/tour";
import "anwyn/tour.css";

const guests = [
  ["Mairi MacLeod", "Room 2", "two nights"],
  ["Jonas Weber", "Room 4", "one night"],
  ["Priya Nair", "The loft", "five nights"],
];

const steps: TourStep[] = [
  { target: "#desk-search", title: "Find anyone", children: "Type a name or a room number." },
  { target: "#desk-arrivals", title: "Today's arrivals", children: "Who is due, and where they sleep." },
  { target: "#desk-add", title: "Book someone in", children: "Press the button to carry on.", press: true },
  { title: "That's the desk", children: "You can run this again whenever you like." },
];

export function TourDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto mt-12 max-w-md rounded-2xl border border-rule p-6">
      <input
        id="desk-search"
        type="search"
        aria-label="Search guests"
        placeholder="Search guests"
        className="w-full rounded-lg border border-rule bg-transparent px-3 py-2"
      />
      <div id="desk-arrivals" className="mt-4 rounded-xl border border-rule px-4 py-3">
        <p className="text-sm text-muted">Arriving today</p>
        <ul className="mt-2 text-sm">
          {guests.map(([name, room, stay]) => (
            <li key={name} className="flex flex-wrap justify-between gap-x-4 py-1">
              <span>{name}</span>
              <span className="text-muted">
                {room}, {stay}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex flex-wrap justify-between gap-3">
        <button type="button" id="desk-add" className="rounded-full border border-rule px-4 py-2 text-sm">
          New booking
        </button>
        <button type="button" className="text-sm underline underline-offset-4" onClick={() => setOpen(true)}>
          Show me round
        </button>
      </div>
      <Tour steps={steps} open={open} onOpenChange={setOpen} />
    </div>
  );
}
