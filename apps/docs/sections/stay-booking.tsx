"use client";

import { useState, useSyncExternalStore } from "react";
import { DateRangePicker, type DateRange } from "anwyn/date-picker";
import { Form, FormButton, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import { Select } from "anwyn/select";
import "anwyn/date-picker.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/select.css";
import type { Send } from "./answer";
import { booking, house, locale, money, rooms as ours } from "./stay";

const price = new Intl.NumberFormat(locale, money);

// Today is only known in the visitor's browser, so the server renders without it.
const never = () => () => {};
const today = () => new Date().toLocaleDateString("en-CA");

const written = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "UTC" });

export interface StayRoom {
  id: string;
  name: string;
  /** For a night. */
  price: number;
  /** Nights that can't be had any more, as "2027-05-13". */
  taken?: readonly string[];
}

export interface StayRequest {
  /** The room's id. */
  room: string;
  /** The day they arrive, as "2027-05-13". */
  from: string;
  /** The day they leave. */
  to: string;
  name: string;
  email: string;
  message: string;
}

interface StayBookingProps {
  /** Your rooms, from a database say. Default: the ones in stay.ts. */
  rooms?: readonly StayRoom[];
  onRequest: Send<StayRequest>;
}

/** A room, the nights and who's asking. `onRequest` takes it from there. */
export function StayBooking({ rooms = ours, onRequest }: StayBookingProps) {
  const [roomId, setRoomId] = useState(rooms[0].id);
  const [stay, setStay] = useState<DateRange>({ from: "", to: "" });
  const [why, setWhy] = useState<string>();
  const min = useSyncExternalStore(never, today, () => undefined);

  const room = rooms.find(({ id }) => id === roomId) ?? rooms[0];
  const chosen = stay.from !== "" && stay.to !== "";
  const nights = chosen ? (Date.parse(stay.to) - Date.parse(stay.from)) / 86_400_000 : 0;

  // The new room may be taken on the nights that were chosen for the last one.
  function choose(id: string): void {
    setRoomId(id);
    const taken = rooms.find((each) => each.id === id)?.taken ?? [];
    if (taken.some((night) => night >= stay.from && night < stay.to)) setStay({ from: "", to: "" });
  }

  async function send(data: FormData): Promise<Errors | void> {
    setWhy(undefined);
    const read = (name: string) => String(data.get(name) ?? "");
    const answer = await onRequest({
      room: roomId,
      ...stay,
      name: read("name"),
      email: read("email"),
      message: read("message"),
    });
    if (answer?.errors) {
      const { from, to, ...others } = answer.errors;
      return { ...others, "stay.from": from ?? to };
    }
    if (answer?.message) {
      setWhy(answer.message);
      throw new Error(answer.message);
    }
  }

  return (
    <section id="book" className="scroll-mt-16 bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.04em] text-balance sm:text-6xl">
            {booking.title}
          </h2>
          <p className="mt-6 max-w-md text-lg leading-8 text-pretty text-muted-foreground">{booking.text}</p>
        </div>
        <Form
          onSubmit={send}
          labels={{
            failed: `${why ?? "That didn\'t go through. Please try again."} You can also write to ${house.email}.`,
          }}
          sent={
            <div>
              <p className="text-3xl font-medium tracking-[-0.03em]">Thank you. We have your request.</p>
              {chosen ? (
                <p className="mt-4 text-lg leading-8 text-muted-foreground">
                  {room.name}, {written(stay.from)} to {written(stay.to)}. Nothing is booked until we write back.
                </p>
              ) : null}
            </div>
          }
        >
          {({ errors }) => (
            <div className="grid gap-4">
              <Select
                label="Room"
                name="room"
                options={rooms.map(({ id, name, price: night }) => ({
                  value: id,
                  label: name,
                  detail: price.format(night),
                }))}
                value={roomId}
                onValueChange={choose}
                className="w-full"
              />
              <DateRangePicker
                className="w-full"
                label="Your stay"
                locale={locale}
                name="stay"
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
                isUnavailable={(day) => room.taken?.includes(day) ?? false}
                required
                error={errors["stay.from"]}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Your name" name="name" autoComplete="name" required maxLength={100} error={errors.name} />
                <Input label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
              </div>
              <Input label="Anything we should know?" name="message" maxLength={2000} />
              <p
                aria-live="polite"
                className="flex min-h-16 items-end justify-between gap-4 border-b border-border pb-4"
              >
                <span className="text-muted-foreground">
                  {chosen ? `${nights} nights at ${price.format(room.price)}` : `${booking.minNights} nights at least`}
                </span>
                {chosen ? (
                  <span className="text-4xl font-medium tracking-[-0.03em] tabular-nums">
                    {price.format(nights * room.price)}
                  </span>
                ) : null}
              </p>
              <FormButton className="w-full">{booking.action}</FormButton>
            </div>
          )}
        </Form>
      </div>
    </section>
  );
}
