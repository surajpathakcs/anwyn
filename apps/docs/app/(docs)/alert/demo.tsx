"use client";

import { useState } from "react";
import { Alert, Banner, type AlertTone } from "anwyn/alert";
import "anwyn/alert.css";

const soft = "min-h-11 rounded-full border border-rule px-5 text-sm font-medium";

export function StormDemo() {
  const [storm, setStorm] = useState(true);
  const [booked, setBooked] = useState(false);
  return (
    <div className="mt-12 rounded-3xl bg-code p-5 sm:p-9">
      <h3 className="text-2xl font-medium tracking-tight">Your stay</h3>
      <Alert
        className="mt-5"
        tone={booked ? "good" : "warn"}
        title={booked ? "You're on Friday's boat" : "No ferry on Thursday afternoon"}
        action={
          booked ? null : (
            <button type="button" onClick={() => setBooked(true)}>
              Move to Friday
            </button>
          )
        }
        open={storm}
        onOpenChange={setStorm}
      >
        {booked
          ? "It leaves Mallaig at 9:40. The room is yours an extra night, on us."
          : "A gale is forecast from noon. The 10:15 should still sail; the 14:30 and 17:50 won't."}
      </Alert>
      <dl className="mt-5 grid grid-cols-2 gap-y-3 border-t border-rule pt-5 sm:grid-cols-3">
        {[
          ["Arrive", booked ? "Friday 8 May" : "Thursday 7 May"],
          ["Leave", "Monday 11 May"],
          ["Room", "Heather"],
        ].map(([what, value]) => (
          <div key={what}>
            <dt className="text-sm text-muted">{what}</dt>
            <dd className="mt-0.5 font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        className={`${soft} mt-7`}
        onClick={() => {
          if (!storm) setBooked(false);
          setStorm(!storm);
        }}
      >
        {storm ? "The storm passes" : "A storm comes in"}
      </button>
    </div>
  );
}

const messages: { tone: AlertTone; title: string; text: string }[] = [
  { tone: "info", title: "The shop shuts at five", text: "It's the only one for eleven miles. We keep milk and eggs." },
  { tone: "good", title: "Your deposit has arrived", text: "The Heather room is yours from the 7th." },
  {
    tone: "warn",
    title: "Your booking is held until Friday",
    text: "After that we may give the room to somebody else.",
  },
  { tone: "bad", title: "The card was refused", text: "Nothing was taken. Try another, or ring us." },
];

export function TonesDemo() {
  return (
    <div className="mt-6 grid gap-3">
      {messages.map(({ tone, title, text }) => (
        <Alert key={tone} tone={tone} title={title}>
          {text}
        </Alert>
      ))}
    </div>
  );
}

export function BannerDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-6 overflow-hidden rounded-3xl bg-code">
      <div className="h-80 overflow-y-auto" tabIndex={0} role="region" aria-label="The guest house's page">
        <Banner
          sticky
          tone="warn"
          title="Gale on Thursday."
          action={<a href="#ferry">See the ferry times</a>}
          open={open}
          onOpenChange={setOpen}
        >
          The afternoon boats won&apos;t sail.
        </Banner>
        <div className="p-7 sm:p-9">
          <p className="text-2xl font-medium tracking-tight">Four rooms on Skye</p>
          <p className="mt-3 max-w-md leading-7 text-muted">
            Bread, eggs and whatever is ripe for breakfast. Supper is one dish, eaten together at seven, with the stove
            lit and the dogs under the table.
          </p>
          <p id="ferry" className="mt-6 scroll-mt-20 max-w-md leading-7 text-muted">
            The boat from Mallaig takes half an hour. Foot passengers can turn up; cars need a place. It&apos;s an hour
            and a half by the bridge instead, and the road is open in all but the worst of it.
          </p>
          <button type="button" className={`${soft} mt-7`} onClick={() => setOpen(true)} disabled={open}>
            Show the warning again
          </button>
        </div>
      </div>
    </div>
  );
}
