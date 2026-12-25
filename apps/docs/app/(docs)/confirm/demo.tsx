"use client";

import { useState } from "react";
import { confirm, Confirmer } from "anwyn/confirm";
import "anwyn/confirm.css";

const ALL = ["The loft", "The byre", "The garden room"];
const button = "min-h-11 rounded-full border border-current/15 px-5 text-sm font-medium";

export function RoomsDemo() {
  const [rooms, setRooms] = useState(ALL);
  const remove = async (room: string) => {
    const yes = await confirm({
      title: `Delete ${room.toLowerCase()}?`,
      text: "Its bookings go with it. This can't be undone.",
      action: "Delete",
      danger: true,
      // Nothing is really deleted: this only takes as long as a server would.
      onConfirm: () =>
        new Promise((done, fail) =>
          setTimeout(
            () => (room === "The byre" ? fail(new Error("Someone is staying there until Friday.")) : done(true)),
            900,
          ),
        ),
    });
    if (yes) setRooms((now) => now.filter((other) => other !== room));
  };

  return (
    <figure className="mt-12 flex flex-col items-center gap-3 rounded-3xl border border-current/10 px-4 py-12">
      <ul aria-label="Rooms" className="w-full max-w-xs">
        {rooms.map((room) => (
          <li key={room} className="flex items-center justify-between gap-4 border-b border-current/10 py-2">
            <span>{room}</span>
            <button type="button" className={button} onClick={() => void remove(room)}>
              Delete
              <span className="sr-only"> {room.toLowerCase()}</span>
            </button>
          </li>
        ))}
      </ul>
      {rooms.length < ALL.length ? (
        <button type="button" className={button} onClick={() => setRooms(ALL)}>
          Put them back
        </button>
      ) : null}
      <Confirmer />
    </figure>
  );
}
