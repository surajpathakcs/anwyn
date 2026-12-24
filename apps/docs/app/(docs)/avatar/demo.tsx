"use client";

import { useEffect, useState } from "react";
import { Avatar, AvatarGroup } from "anwyn/avatar";
import "anwyn/avatar.css";

// Everyone here goes by the view they like best. Mhairi's has been missing since the spring.
const staff = [
  { name: "Isla MacLeod", photo: "p1015.jpg", status: "online", does: "Runs the house" },
  { name: "Ruaridh Beaton", photo: "p1018.jpg", status: "busy", does: "Cooks, until ten" },
  { name: "Mhairi Nicolson", photo: "gone.jpg", status: "online", does: "Rooms and linen" },
  { name: "Jean-Luc Martin", photo: "p1039.jpg", status: "away", does: "Boats, back at four" },
  { name: "Euan Gillies", photo: "p1043.jpg", status: "offline", does: "Nights" },
  { name: "Catriona van der Berg", photo: "p1050.jpg", status: "offline", does: "Garden, in summer" },
  { name: "Finlay Ross", photo: "p29.jpg", status: "offline", does: "Bread, on Saturdays" },
] as const;

/** When each photo comes over the island's connection, in milliseconds. */
const WAITS = [700, 1500, 1100, 2300, 1900];

export function StaffDemo() {
  const [round, setRound] = useState(0);
  const [here, setHere] = useState<readonly number[]>([]);
  useEffect(() => {
    const timers = WAITS.map((wait, i) => setTimeout(() => setHere((now) => [...now, i]), wait));
    return () => timers.forEach(clearTimeout);
  }, [round]);

  return (
    <div className="mt-12 rounded-3xl bg-code p-7 sm:p-9">
      <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {staff.slice(0, 5).map(({ name, photo, status, does }, i) => (
          <li key={name} className="flex items-center gap-4">
            <Avatar
              name={name}
              src={here.includes(i) ? `/samples/${photo}` : undefined}
              status={status}
              className="text-2xl"
            />
            <div className="min-w-0">
              <p className="font-medium">{name}</p>
              <p className="text-sm text-muted">{does}</p>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-7 min-h-11 rounded-full border border-rule px-5 text-sm font-medium"
        onClick={() => {
          setHere([]);
          setRound(round + 1);
        }}
      >
        Load the photos again
      </button>
    </div>
  );
}

export function GroupDemo() {
  const [all, setAll] = useState(false);
  return (
    <div className="mt-6 rounded-3xl bg-code p-7 sm:p-9">
      <AvatarGroup label="Who works here" className="text-xl" max={all ? staff.length : 4} onMore={() => setAll(true)}>
        {staff.map(({ name, photo, status }) => (
          <Avatar key={name} name={name} src={`/samples/${photo}`} status={status} />
        ))}
      </AvatarGroup>
      <p className="mt-5 text-muted">{all ? "All seven of us." : "Four of us today, and three more in the week."}</p>
    </div>
  );
}

export function SizesDemo() {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-5 rounded-3xl bg-code p-7 sm:p-9">
      <Avatar name="Isla MacLeod" className="size-6" />
      <Avatar name="Ruaridh Beaton" className="size-9" status="online" />
      <Avatar name="Mhairi Nicolson" className="text-2xl" status="away" />
      <Avatar name="Jean-Luc Martin" className="text-4xl" status="busy" />
      <Avatar name="Euan Gillies" className="size-20" shape="square" status="offline" />
      <Avatar name="Finlay Ross" className="size-20 rounded-xl" src="/samples/p29.jpg" shape="square" />
    </div>
  );
}
