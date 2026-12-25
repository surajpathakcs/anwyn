"use client";

import { useEffect, useState } from "react";
import { Bell, Notifications, type Notice } from "anwyn/notifications";
import "anwyn/notifications.css";

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

const day = (): Notice[] => [
  { id: "ferry", title: "The ferry is late", text: "Ailsa will be in after eight.", at: ago(4), group: "ailsa" },
  { id: "ailsa", title: "Ailsa asked about supper", text: "Could you keep it warm?", at: ago(22), group: "ailsa" },
  { id: "loft", title: "The Loft is booked", text: "Tom and Bea, two nights from Friday.", at: ago(75) },
  { id: "eggs", title: "Six eggs this morning", text: "The speckled hen is back at work.", at: ago(190) },
  { id: "scarf", title: "A blue scarf was left behind", text: "It's on the peg by the door.", at: ago(60 * 26) },
  { id: "sweep", title: "The chimneys are done", at: ago(60 * 29), read: true },
  {
    id: "butcher",
    title: "The butcher's order came",
    text: "All of it, and a bone for the dog.",
    at: ago(60 * 74),
    read: true,
  },
];

const happenings = [
  ["The kettle has boiled", "Tea in the front room."],
  ["Inès wrote about May", "Is the Garden Room free the first week?"],
  ["Rain by four", "The washing is still out."],
  ["A parcel at the gate", "It looks like the new curtains."],
] as const;

export function DayDemo() {
  const [items, setItems] = useState<readonly Notice[] | null>(null);
  const [next, setNext] = useState(0);
  const unread = (items ?? []).filter((item) => item.read !== true).length;

  // The times are counted back from the visitor's own clock, which the server hasn't got.
  useEffect(() => {
    const first = setTimeout(() => setItems(day()), 0);
    return () => clearTimeout(first);
  }, []);

  const happen = () => {
    const [title, text] = happenings[next % happenings.length] ?? happenings[0];
    setItems((all) => [{ id: `new-${next}`, title, text, at: new Date() }, ...(all ?? [])]);
    setNext(next + 1);
  };

  return (
    <div className="mt-12 rounded-3xl bg-code p-4 sm:p-7">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between gap-3 pb-4">
          <Bell count={unread} />
          <button
            type="button"
            onClick={happen}
            className="min-h-11 rounded-full border border-rule bg-background px-4 font-medium"
          >
            Let something happen
          </button>
        </div>
        {items === null ? (
          <div className="h-[33em]" />
        ) : (
          <Notifications
            className="overflow-hidden rounded-2xl [--anwyn-notifications-paper:var(--background)]"
            items={items}
            filter
            onRead={(ids) =>
              setItems((all) => (all ?? []).map((one) => (ids.includes(one.id) ? { ...one, read: true } : one)))
            }
            onRemove={(ids) => setItems((all) => (all ?? []).filter((one) => !ids.includes(one.id)))}
          />
        )}
      </div>
    </div>
  );
}
