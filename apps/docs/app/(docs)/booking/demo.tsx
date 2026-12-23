"use client";

import { Booking } from "anwyn/booking";
import "anwyn/booking.css";

// Made from a fixed date, not from today, so that the page is the same on the server, in the browser and every day.
const slots = [1, 3, 4, 8, 10, 11, 15, 17, 22, 24].flatMap((date, i) => {
  const hours = i % 3 === 0 ? [9, 10, 11, 13, 14, 15, 16, 18] : [10, 11, 14, 16];
  // June on Skye is an hour ahead of UTC.
  return hours.map((hour) => new Date(Date.UTC(2027, 5, date, hour - 1)).toISOString());
});
// 11:00 on the first day is always taken by someone else, to show what happens then.
const taken = Date.UTC(2027, 5, 1, 10);

const book = ({ start }: { start: string }): Promise<void> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Date.parse(start) === taken) reject(new Error("That time has gone."));
      else resolve();
    }, 900);
  });

const field =
  "mt-1.5 block w-full rounded-xl border border-rule bg-background px-3 py-2.5 text-base text-foreground outline-offset-2";

export function BookingDemo() {
  return (
    <div className="mt-12">
      <Booking
        className="mx-auto"
        title="Introductory call"
        duration={30}
        slots={slots}
        timeZone="Europe/London"
        onBook={book}
      >
        <label className="text-sm text-muted">
          Name
          <input className={field} name="name" autoComplete="name" required />
        </label>
        <label className="text-sm text-muted">
          E-mail
          <input className={field} name="email" type="email" autoComplete="email" required />
        </label>
      </Booking>
    </div>
  );
}
