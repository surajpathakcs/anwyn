"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { DateRangePicker, type DateRange } from "anwyn/date-picker";
import "anwyn/date-picker.css";
import { Dialog } from "anwyn/dialog";
import "anwyn/dialog.css";
import { Select } from "anwyn/select";
import "anwyn/select.css";
import { booking, rooms } from "./content";

const options = rooms.map((room) => ({ value: room.id, label: room.name, detail: `£${room.price}` }));

// Today is only known in the visitor's browser, so the server renders without it.
const never = () => () => {};
const today = () => new Date().toLocaleDateString("en-CA");

const written = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export function Booking() {
  const [roomId, setRoomId] = useState(rooms[0].id);
  const [stay, setStay] = useState<DateRange>({ from: "", to: "" });
  const [open, setOpen] = useState(false);
  const min = useSyncExternalStore(never, today, () => undefined);

  const room = rooms.find((each) => each.id === roomId) ?? rooms[0];
  const chosen = stay.from !== "" && stay.to !== "";
  const nights = chosen ? (Date.parse(stay.to) - Date.parse(stay.from)) / 86_400_000 : 0;
  const total = `£${nights * room.price}`;

  return (
    <section id="book" className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-40">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.04em] text-balance sm:text-6xl">
            {booking.title}
          </h2>
          <p className="mt-6 max-w-md text-lg leading-8 text-(--quiet)">{booking.text}</p>
        </div>
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (chosen) setOpen(true);
          }}
        >
          <Select label="Room" options={options} value={roomId} onValueChange={setRoomId} className="w-full" />
          <DateRangePicker
            className="w-full"
            label="Your stay"
            labels={{
              from: "Arrive",
              to: "Leave",
              askFrom: "Choose the day you arrive",
              askTo: "Choose the day you leave",
            }}
            value={stay}
            onValueChange={setStay}
            min={min}
            minNights={booking.minNights}
          />
          <p aria-live="polite" className="flex min-h-20 items-end justify-between gap-4 border-b border-(--line) pb-4">
            <span className="text-(--quiet)">
              {chosen ? `${nights} nights at £${room.price}` : `${booking.minNights} nights at least`}
            </span>
            {chosen ? <span className="text-4xl font-medium tracking-[-0.03em] tabular-nums">{total}</span> : null}
          </p>
          <Button type="submit" className="w-full justify-center text-base" disabled={!chosen}>
            {booking.action}
          </Button>
        </form>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="This is a template"
        text="Nothing was sent and no room is held. Connect this button to your own booking service or email."
      >
        {chosen ? (
          <p>
            {room.name}, {written(stay.from)} to {written(stay.to)}: {total} for {nights} nights.
          </p>
        ) : null}
        <Button className="mt-5 w-full justify-center" onClick={() => setOpen(false)}>
          Close
        </Button>
      </Dialog>
    </section>
  );
}
