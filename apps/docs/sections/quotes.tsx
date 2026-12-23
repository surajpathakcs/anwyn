"use client";

import { useState } from "react";

const quotes = [
  {
    who: "Maya Lindqvist",
    from: "North Wall Climbing",
    says: "I used to keep a list of who owed me what on the back of the till. I haven’t looked at it since June.",
  },
  {
    who: "Joseph Adeyemi",
    from: "Harbour Coffee",
    says: "Our suppliers think we hired someone. We didn’t. We just stopped forgetting.",
  },
  {
    who: "Fern Whitlock",
    from: "Fern & Daughters",
    says: "The first reminder it wrote was kinder than the one I had in mind, and it worked the same afternoon.",
  },
];

/** One voice at a time, set large. Choose whose. */
export function Quotes() {
  const [shown, setShown] = useState(0);
  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-32">
      <h2 className="sr-only">What people say</h2>
      <div className="mx-auto max-w-6xl">
        {/* All in one cell, so the page doesn't move when a longer one is chosen. */}
        <div className="grid" aria-live="polite">
          {quotes.map(({ who, says }, i) => (
            <blockquote
              key={who}
              inert={i !== shown}
              className={`col-start-1 row-start-1 max-w-5xl text-[clamp(1.875rem,4.6vw,4rem)] leading-[1.1] font-medium tracking-[-0.035em] text-pretty transition-[opacity,translate,filter] ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
                i === shown ? "delay-150 duration-700" : "opacity-0 blur-[6px] duration-200 motion-safe:translate-y-4"
              }`}
            >
              {says}
            </blockquote>
          ))}
        </div>
        <ul className="mt-14 grid gap-x-6 sm:mt-24 sm:grid-cols-3">
          {quotes.map(({ who, from }, i) => (
            <li key={who}>
              <button
                type="button"
                aria-pressed={i === shown}
                onClick={() => setShown(i)}
                className="relative w-full cursor-pointer border-t border-border py-5 text-left text-muted-foreground transition-colors before:absolute before:inset-x-0 before:-top-px before:h-px before:origin-left before:scale-x-0 before:bg-foreground before:transition-[scale] before:duration-500 hover:text-foreground aria-pressed:text-foreground aria-pressed:before:scale-x-100"
              >
                <span className="block font-medium">{who}</span>
                <span className="mt-0.5 block text-[0.9375rem] text-muted-foreground">{from}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
