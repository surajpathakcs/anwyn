"use client";

import { useState } from "react";
import { Loader } from "anwyn/loader";
import "anwyn/loader.css";

const late = [
  { after: 3000, text: "Still asking the house…" },
  { after: 7000, text: "Longer than usual. It's worth waiting a little." },
];

export function WaitDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className="mt-12 grid justify-items-center gap-7 rounded-3xl bg-code p-7 sm:p-9">
      <div key={round} className="grid min-h-32 place-items-center">
        <Loader kind="leaf" size={56} label="Looking for free nights" late={late} />
      </div>
      <button
        type="button"
        className="min-h-11 rounded-full border border-rule px-5 text-sm font-medium"
        onClick={() => setRound(round + 1)}
      >
        Wait again
      </button>
    </div>
  );
}

export function KindsDemo() {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-around gap-10 rounded-3xl bg-code p-7 sm:p-9">
      {(["ring", "dots", "leaf", "line"] as const).map((kind) => (
        <Loader key={kind} kind={kind} after={0} size={40} />
      ))}
    </div>
  );
}
