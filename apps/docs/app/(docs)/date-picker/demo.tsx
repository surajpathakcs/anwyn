"use client";

import { useState } from "react";
import Image from "next/image";
import { Calendar, DatePicker, DateRangePicker, type DateRange } from "anwyn/date-picker";
import "anwyn/date-picker.css";

// For the examples with rules: a season that is always ahead, so they never go stale.
const OPEN = "2027-04-01";
const SHUT = "2027-10-31";
const taken = new Set(["2027-05-08", "2027-05-09", "2027-05-10", "2027-05-18", "2027-05-22", "2027-05-23"]);

const weekend = (day: string): boolean => [5, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
const priceOf = (day: string): number => (weekend(day) ? 135 : 110);
const price = (day: string) => `£${priceOf(day)}`;
const seasonPrice = (day: string) => (day < OPEN || day > SHUT || taken.has(day) ? null : price(day));

/** The nights of a stay, the last day being the one you leave on. */
function nightsOf({ from, to }: DateRange): string[] {
  const nights: string[] = [];
  if (!from || !to) return nights;
  for (let at = Date.parse(from); at < Date.parse(to); at += 86_400_000) {
    nights.push(new Date(at).toISOString().slice(0, 10));
  }
  return nights;
}

export function StayDemo() {
  const [stay, setStay] = useState<DateRange>({ from: "2027-05-13", to: "2027-05-16" });
  const nights = nightsOf(stay);
  const total = nights.reduce((sum, night) => sum + priceOf(night), 0);

  return (
    <figure className="mt-12 grid items-start gap-6 sm:grid-cols-2">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl">
        <Image
          src="/samples/p1018.jpg"
          alt="Hills and low cloud seen from the house"
          fill
          loading="eager"
          sizes="(min-width: 832px) 392px, 100vw"
          className="object-cover"
        />
      </div>
      <div>
        <p className="text-2xl font-medium tracking-[-0.03em]">The loft room</p>
        <p className="mt-1 text-muted">Sleeps two, looks west.</p>
        <DateRangePicker
          className="mt-5 w-full"
          label="Your stay"
          name="stay"
          labels={{
            from: "Arrive",
            to: "Leave",
            askFrom: "Choose the day you arrive",
            askTo: "Choose the day you leave",
          }}
          value={stay}
          onValueChange={setStay}
          defaultMonth="2027-05"
          noteOf={price}
        />
        <figcaption className="mt-4 flex justify-between gap-4 border-t border-rule pt-4 tabular-nums">
          <span className="text-muted">
            {nights.length > 0
              ? `${nights.length} ${nights.length === 1 ? "night" : "nights"}`
              : "Choose the day you arrive and the day you leave"}
          </span>
          {nights.length > 0 ? <span className="font-medium">£{total}</span> : null}
        </figcaption>
      </div>
    </figure>
  );
}

/** Every rule at once. */
export function RulesDemo() {
  return (
    <DateRangePicker
      className="mt-6"
      label="A stay of 2 to 14 nights"
      min={OPEN}
      max={SHUT}
      minNights={2}
      maxNights={14}
      defaultMonth="2027-05"
      isUnavailable={(day) => taken.has(day)}
      noteOf={seasonPrice}
    />
  );
}

export function FerryDemo() {
  return (
    <DatePicker
      className="mt-6"
      label="Ferry from Mallaig"
      name="ferry"
      defaultValue="2027-05-13"
      min={OPEN}
      max={SHUT}
      // No boat on Sundays.
      isUnavailable={(day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 0}
    />
  );
}

export function CalendarDemo() {
  return <Calendar className="mx-auto mt-6" defaultMonth="2027-05" noteOf={seasonPrice} min={OPEN} max={SHUT} />;
}
