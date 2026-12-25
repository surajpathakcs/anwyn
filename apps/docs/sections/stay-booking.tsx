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
import { booking, house, locale, money, rooms } from "./stay";
import { requestStay } from "./stay-request";

const price = new Intl.NumberFormat(locale, money);
const options = rooms.map((room) => ({ value: room.id, label: room.name, detail: price.format(room.price) }));

// Today is only known in the visitor's browser, so the server renders without it.
const never = () => () => {};
const today = () => new Date().toLocaleDateString("en-CA");

const written = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "UTC" });

/** A room, the nights and who's asking. `requestStay` sends it to you. */
export function StayBooking() {
  const [roomId, setRoomId] = useState(rooms[0].id);
  const [stay, setStay] = useState<DateRange>({ from: "", to: "" });
  const [connected, setConnected] = useState(true);
  const min = useSyncExternalStore(never, today, () => undefined);

  const room = rooms.find(({ id }) => id === roomId) ?? rooms[0];
  const chosen = stay.from !== "" && stay.to !== "";
  const nights = chosen ? (Date.parse(stay.to) - Date.parse(stay.from)) / 86_400_000 : 0;

  async function send(data: FormData): Promise<Errors | void> {
    const answer = await requestStay(data);
    if (answer.state === "wrong") return answer.errors;
    setConnected(answer.state === "sent");
    if (answer.state === "unconnected") throw new Error("Not connected yet");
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
            failed: connected
              ? `That didn't go through. Please try again, or write to ${house.email}.`
              : `This form isn't connected yet, so nothing was sent. Please write to ${house.email}.`,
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
                options={options}
                value={roomId}
                onValueChange={setRoomId}
                className="w-full"
              />
              <DateRangePicker
                className="w-full"
                label="Your stay"
                locale={locale}
                name="stay"
                labels={{ from: "Arrive", to: "Leave" }}
                value={stay}
                onValueChange={setStay}
                min={min}
                minNights={booking.minNights}
                required
                error={errors["stay.from"]}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Your name" name="name" autoComplete="name" required maxLength={100} error={errors.name} />
                <Input label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
              </div>
              <Input label="Anything we should know?" name="message" maxLength={2000} />
              <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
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
