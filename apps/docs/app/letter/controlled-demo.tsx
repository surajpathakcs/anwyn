"use client";

import { useState } from "react";
import { Letter } from "anwyn/letter";
import "anwyn/letter.css";

/** A letter driven by a button instead of by scrolling. */
export function ControlledDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-6 flex flex-col items-center gap-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-full border border-rule px-5 py-2 text-sm hover:bg-code focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        {open ? "Fold" : "Open"}
      </button>
      <Letter seal="A" open={open} onOpenChange={() => {}}>
        <p>Dear you,</p>
        <p className="mt-4">This letter moves only when the button does.</p>
      </Letter>
    </div>
  );
}
