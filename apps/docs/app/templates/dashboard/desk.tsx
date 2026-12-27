"use client";

import { CommandMenu, type Command } from "anwyn/command-menu";
import { Button } from "anwyn/button";
import { toast, Toaster } from "anwyn/toast";
import { Tooltip } from "anwyn/tooltip";
import "anwyn/button.css";
import "anwyn/command-menu.css";
import "anwyn/toast.css";
import "anwyn/tooltip.css";
import { useState } from "react";
import { Arrivals } from "./arrivals";
import { Bookings, views } from "./bookings";
import { bookings as start, house, rooms, stayOf, switches, totalOf, type Booking, type SwitchId } from "./content";
import { Sold } from "./sold";
import { Switches } from "./switches";
import { Takings } from "./takings";

const palette =
  "[--paper:light-dark(#fbfaf6,#1b1a17)] [--ink:light-dark(#262421,#eae7df)] " +
  "[--quiet:light-dark(#6a665e,#a19d94)] [--accent:light-dark(#3f6b4f,#8fbf9c)]";

const sections = [
  ["tonight", "Tonight"],
  ["nights", "Nights sold"],
  ["bookings", "Bookings"],
  ["money", "Money"],
  ["house", "The house"],
] as const;

export function Desk() {
  const [bookings, setBookings] = useState(start);
  const [checkedIn, setCheckedIn] = useState<string[]>([]);
  const [on, setOn] = useState<Record<SwitchId, boolean>>({ online: true, stove: true, garden: false });
  const [view, setView] = useState("all");
  const [room, setRoom] = useState("any");
  const [selected, setSelected] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);

  const arrivals = bookings.filter((b) => b.arrives === house.day);
  const tonight = bookings.filter((b) => b.arrives <= house.day && b.arrives + b.nights > house.day);
  const owed = bookings.filter((b) => !b.paid).reduce((sum, b) => sum + totalOf(b), 0);
  const extra = bookings
    .filter((b) => b.paid && !start.find((s) => s.id === b.id)!.paid)
    .reduce((sum, b) => sum + totalOf(b), 0);

  function checkIn(booking: Booking) {
    setCheckedIn((ids) => [...ids, booking.id]);
    toast.done(`${booking.guest} checked in`, {
      action: { label: "Undo", onPress: () => setCheckedIn((ids) => ids.filter((id) => id !== booking.id)) },
    });
  }

  function markPaid(rows: Booking[]) {
    const due = rows.filter((b) => !b.paid).map((b) => b.id);
    if (due.length === 0) return void toast("Those are already paid");
    const set = (paid: boolean) => setBookings((all) => all.map((b) => (due.includes(b.id) ? { ...b, paid } : b)));
    set(true);
    toast.done(due.length === 1 ? "Booking marked paid" : `${due.length} bookings marked paid`, {
      action: { label: "Undo", onPress: () => set(false) },
    });
  }

  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView();

  const commands: Command[] = [
    ...arrivals
      .filter((b) => stayOf(b, checkedIn) === "Arriving")
      .map((b) => ({ id: `in-${b.id}`, group: "Tonight", label: `Check in ${b.guest}`, onSelect: () => checkIn(b) })),
    ...switches.map((s) => ({
      id: s.id,
      group: "The house",
      label: s.label,
      hint: on[s.id] ? "On" : "Off",
      onSelect: () => setOn((all) => ({ ...all, [s.id]: !all[s.id] })),
    })),
    ...views.map((v) => ({
      id: `view-${v.id}`,
      group: "Bookings",
      label: `Show bookings: ${v.label}`,
      onSelect: () => {
        setView(v.id);
        goTo("bookings");
      },
    })),
    ...rooms.map((r) => ({
      id: `room-${r.id}`,
      group: "Rooms",
      label: `Bookings for ${r.name}`,
      onSelect: () => {
        setView("all");
        setRoom(r.id);
        goTo("bookings");
      },
    })),
    ...sections.map(([id, label]) => ({ id: `go-${id}`, group: "Go to", label, onSelect: () => goTo(id) })),
  ];

  return (
    <div className={`${palette} min-h-screen flex-1 bg-(--paper) text-(--ink)`}>
      <div className="mx-auto max-w-6xl px-5 pb-24 sm:px-10">
        <header className="flex items-center justify-between gap-4 py-5">
          <p className="font-medium">
            {house.name} <span className="font-normal text-(--quiet)">{house.place}</span>
          </p>
          <nav aria-label="Sections" className="hidden gap-6 text-sm text-(--quiet) md:flex">
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="hover:text-(--ink)">
                {label}
              </a>
            ))}
          </nav>
          <Tooltip content="Do anything" shortcut="Ctrl K" side="bottom">
            <Button variant="soft" onClick={() => setMenu(true)}>
              Search
            </Button>
          </Tooltip>
        </header>

        <main className="grid gap-16 pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-x-20 lg:pt-12">
          <Arrivals
            arrivals={arrivals}
            checkedIn={checkedIn}
            occupied={new Set(tonight.map((b) => b.room)).size}
            onCheckIn={checkIn}
          />
          <div className="grid content-start gap-12">
            <Takings extra={extra} owed={owed} />
            <Switches on={on} onChange={(id, value) => setOn((all) => ({ ...all, [id]: value }))} />
          </div>
          <div className="grid min-w-0 gap-16 lg:col-span-2">
            <Sold />
            <Bookings
              bookings={bookings}
              checkedIn={checkedIn}
              view={view}
              onViewChange={setView}
              room={room}
              onRoomChange={setRoom}
              selected={selected}
              onSelectedChange={setSelected}
              onMarkPaid={markPaid}
              onSendDirections={(rows) =>
                toast.done(
                  rows.length === 1
                    ? `Directions sent to ${rows[0].guest}`
                    : `Directions sent to ${rows.length} guests`,
                )
              }
            />
          </div>
        </main>
      </div>

      <CommandMenu commands={commands} open={menu} onOpenChange={setMenu} placeholder="Check in, find a room, go to" />
      <Toaster />
    </div>
  );
}
