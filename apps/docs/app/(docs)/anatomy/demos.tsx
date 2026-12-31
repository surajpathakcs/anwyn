"use client";

import { useId, useState } from "react";
import { Anatomy } from "anwyn/anatomy";

const button = "rounded-full border border-edge px-4 py-2 text-sm";

/** Three buttons in a row; hover the row to see its measurements. */
export function RowDemo() {
  return (
    <div className="mt-8 flex flex-col items-center py-10">
      <Anatomy name="row">
        <div className="flex gap-3">
          <button type="button" className={button}>
            Save
          </button>
          <button type="button" className={button}>
            Share
          </button>
          <button type="button" className={button}>
            Delete
          </button>
        </div>
      </Anatomy>
      <p className="mt-10 text-sm text-muted">Hover the row.</p>
    </div>
  );
}

/** A small form whose drawing is driven by a checkbox. */
export function ControlledDemo() {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <div className="mt-8 flex flex-col items-center py-10">
      <Anatomy open={open} name="form">
        <div className="flex w-64 flex-col gap-2 p-4">
          <label htmlFor={`${id}-email`} className="text-sm">
            Email
          </label>
          <input
            id={`${id}-email`}
            type="email"
            className="rounded-md border border-edge bg-background px-3 py-2 text-sm"
          />
          <button type="button" className={button}>
            Subscribe
          </button>
        </div>
      </Anatomy>
      <label className="mt-10 flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
        Show measurements
      </label>
    </div>
  );
}
