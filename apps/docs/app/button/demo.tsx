"use client";

import { Button } from "anwyn/button";
import "anwyn/button.css";

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const offline = (): Promise<never> => after(1200).then(() => Promise.reject(new Error("The demo is offline.")));

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" strokeLinejoin="round" />
  </svg>
);

/** Work that succeeds, work that fails, and a link. */
export function ButtonDemo() {
  return (
    <div className="flex min-h-64 flex-wrap items-center justify-center gap-4 py-16">
      <Button className="text-lg" onClick={() => after(1400)}>
        Save changes
      </Button>
      <Button className="text-lg" tone="soft" onClick={offline}>
        Send offline
      </Button>
      <Button className="text-lg" tone="plain" href="#usage">
        See the code <Arrow />
      </Button>
    </div>
  );
}
