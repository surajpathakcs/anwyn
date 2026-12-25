"use client";

import { useState } from "react";
import { Empty } from "anwyn/empty";
import "anwyn/empty.css";

const rooms = ["Heather", "Bracken", "Juniper"];

export function SearchDemo() {
  const [word, setWord] = useState("loft");
  const found = rooms.filter((room) => room.toLowerCase().includes(word.trim().toLowerCase()));
  return (
    <div className="mt-12 rounded-3xl bg-code p-7 sm:p-9">
      <label className="grid gap-1.5 text-sm text-muted">
        Look for a room
        <input
          type="search"
          className="min-h-11 w-full rounded-xl border border-rule bg-background px-4 text-base text-foreground"
          placeholder="Try “loft”"
          value={word}
          onChange={(event) => setWord(event.target.value)}
        />
      </label>
      <div className="mt-5 grid min-h-72 content-center">
        {found.length ? (
          <ul className="grid gap-2">
            {found.map((room) => (
              <li key={room} className="rounded-xl border border-rule bg-background px-4 py-3">
                The {room} room
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            picture="search"
            live
            title={`Nothing for “${word.trim()}”`}
            text="We've three rooms, and none goes by that."
            action={
              <button type="button" onClick={() => setWord("")}>
                Show all three
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}

export function PicturesDemo() {
  return (
    <div className="mt-6 grid rounded-3xl bg-code p-3 sm:grid-cols-2">
      <Empty title="No stays yet" text="Each one will be a line here." />
      <Empty picture="photos" title="No photographs yet" text="The garden in June is a good start." />
      <Empty picture="messages" title="No notes yet" text="What guests write lands here." />
      <Empty picture="chart" title="Nothing to draw yet" text="Come back after a week of bookings." />
    </div>
  );
}
