"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Counter } from "anwyn/counter";
import "anwyn/counter.css";
import { Dialog } from "anwyn/dialog";
import "anwyn/dialog.css";

const solid =
  "h-12 w-full cursor-pointer rounded-full bg-[var(--anwyn-dialog-ink)] px-6 font-medium text-[var(--anwyn-dialog-paper)]";

function Opener({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-12 cursor-pointer rounded-full bg-[#fdfcfa] px-6 font-medium text-[#1f1e1b] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
    >
      {children}
    </button>
  );
}

function Nights({ nights, onChange }: { nights: number; onChange: (nights: number) => void }) {
  const step = "grid size-11 cursor-pointer place-items-center rounded-full bg-[var(--anwyn-dialog-edge)] text-lg";
  return (
    <div className="flex items-center justify-between">
      <span>Nights</span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          className={step}
          aria-label="One night fewer"
          onClick={() => onChange(Math.max(1, nights - 1))}
        >
          −
        </button>
        <span className="w-8 text-center">
          <Counter value={nights} />
        </span>
        <button
          type="button"
          className={step}
          aria-label="One night more"
          onClick={() => onChange(Math.min(9, nights + 1))}
        >
          +
        </button>
      </span>
    </div>
  );
}

const stops = [
  { photo: "p1018", place: "Quiraing", when: "Friday, on foot" },
  { photo: "p1015", place: "Lysefjord", when: "Sunday, by ferry" },
  { photo: "p15", place: "The falls", when: "Monday, if it rains" },
];

/** A lodge that doesn't exist: booking it, the trip around it, and a question. */
export function DialogDemo() {
  const [open, setOpen] = useState<"stay" | "trip" | "ask" | null>(null);
  const [nights, setNights] = useState(2);
  const close = () => setOpen(null);

  return (
    <div className="relative mt-12 grid h-[30rem] content-end overflow-hidden rounded-3xl p-6 sm:p-9 lg:-mx-24">
      <Image
        src="/samples/p1018.jpg"
        alt="A green ridge above a wide, empty valley"
        fill
        loading="eager"
        sizes="(min-width: 1024px) 976px, 100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/15 to-transparent" />
      <div className="relative text-white">
        <p className="text-4xl font-medium tracking-tight sm:text-5xl">The last house</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Opener onClick={() => setOpen("stay")}>Stay here</Opener>
          <Opener onClick={() => setOpen("trip")}>Your trip</Opener>
          <Opener onClick={() => setOpen("ask")}>Ask the keeper</Opener>
        </div>
      </div>

      <Dialog
        open={open === "stay"}
        onClose={close}
        title="How long will you stay?"
        text="Breakfast is included, and so is the weather."
      >
        <Nights nights={nights} onChange={setNights} />
        <p className="mt-5 flex items-baseline justify-between border-t border-[var(--anwyn-dialog-edge)] pt-5">
          <span>In all</span>
          <span className="text-3xl font-medium tracking-tight">
            <Counter
              value={nights * 118}
              locale="en-GB"
              format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
            />
          </span>
        </p>
        <button type="button" className={`${solid} mt-6`} onClick={close}>
          Keep it for me
        </button>
      </Dialog>

      <Dialog open={open === "trip"} onClose={close} side="right" title="Your trip" text="Three stops, four days.">
        <ul className="space-y-6">
          {stops.map(({ photo, place, when }) => (
            <li key={place}>
              <Image
                src={`/samples/${photo}.jpg`}
                alt=""
                width={432}
                height={240}
                className="h-40 w-full rounded-2xl object-cover"
              />
              <p className="mt-3 font-medium">{place}</p>
              <p className="text-[var(--anwyn-dialog-quiet)]">{when}</p>
            </li>
          ))}
        </ul>
      </Dialog>

      <Dialog
        open={open === "ask"}
        onClose={close}
        side="bottom"
        title="Ask the keeper"
        text="Morag answers in the evening, once the sheep are in."
      >
        <textarea
          aria-label="Your question"
          rows={3}
          placeholder="Is there a bath?"
          className="block w-full resize-none rounded-2xl bg-[var(--anwyn-dialog-edge)] p-4 text-base outline-offset-2 placeholder:text-[var(--anwyn-dialog-quiet)] focus-visible:outline-2"
        />
        <button type="button" className={`${solid} mt-4`} onClick={close}>
          Send
        </button>
      </Dialog>
    </div>
  );
}
