"use client";

import Image from "next/image";
import { useState } from "react";
import { Popover } from "anwyn/popover";
import "anwyn/popover.css";

const seasons = [
  { name: "Winter", months: "November to February", price: 88 },
  { name: "Spring", months: "March to May", price: 112 },
  { name: "Summer", months: "June to August", price: 146 },
  { name: "Autumn", months: "September and October", price: 118 },
];

const pill =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full bg-foreground px-5 text-[15px] font-medium text-background";

export function RatesDemo() {
  // Kept out here, so a note half written is still there when the panel is opened again.
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState("");
  return (
    <div className="mt-12 overflow-hidden rounded-3xl bg-code sm:grid sm:grid-cols-2">
      <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-80">
        <Image
          src="/samples/p28.jpg"
          alt="A wooded ravine with a stream running over rocks"
          fill
          loading="eager"
          sizes="(min-width: 832px) 392px, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-col items-start justify-center p-7 sm:p-9">
        <p className="text-2xl font-medium tracking-[-0.03em]">The Garden Room</p>
        <p className="mt-2 text-muted">On the ground floor, by the burn. Sleeps two.</p>
        <div className="mt-6">
          <Popover
            label="Rates for the Garden Room"
            arrow
            content={(close) => (
              <form
                className="w-64"
                onSubmit={(event) => {
                  event.preventDefault();
                  setSaved(note.trim());
                  close();
                }}
              >
                <dl>
                  {seasons.map(({ name, months, price }) => (
                    <div key={name} className="flex items-baseline justify-between gap-4 py-1.5">
                      <dt>
                        {name}
                        <span className="block text-[13px] leading-4 text-muted">{months}</span>
                      </dt>
                      <dd className="tabular-nums">£{price}</dd>
                    </div>
                  ))}
                </dl>
                <label className="mt-3 block border-t border-rule pt-3 text-[13px] text-muted">
                  A note for the desk
                  <input
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Dog, 9 years old, sleeps a lot"
                    className="mt-1.5 block h-11 w-full rounded-xl border border-rule bg-transparent px-3 text-base text-foreground"
                  />
                </label>
                <button type="submit" className={`mt-3 w-full justify-center ${pill}`}>
                  Keep the note
                </button>
              </form>
            )}
          >
            <button type="button" className={pill}>
              Rates
            </button>
          </Popover>
        </div>
        <p className="mt-4 min-h-6 text-sm text-muted" role="status">
          {saved ? `Noted: ${saved}` : ""}
        </p>
      </div>
    </div>
  );
}

export function GuestDemo() {
  return (
    <div className="mt-10 text-xl leading-9">
      Tonight&apos;s last arrival is{" "}
      <Popover
        openOn="hover"
        align="start"
        label="Morag Sinclair"
        content={
          <div className="flex w-72 gap-3.5">
            <Image
              src="/samples/p1018.jpg"
              alt=""
              width={56}
              height={56}
              className="size-14 flex-none rounded-xl object-cover"
            />
            <div>
              <p className="font-medium">Morag Sinclair</p>
              <p className="text-sm text-muted">Her sixth stay. Likes the Loft, porridge at seven and no radio.</p>
              <a href="tel:+441470000000" className="mt-1.5 inline-block text-sm underline underline-offset-4">
                Call about the ferry
              </a>
            </div>
          </div>
        }
      >
        <button
          type="button"
          className="cursor-pointer underline decoration-rule decoration-2 underline-offset-[6px] hover:decoration-current"
        >
          Morag Sinclair
        </button>
      </Popover>
      , on the 18:10 from Lochmaddy.
    </div>
  );
}
