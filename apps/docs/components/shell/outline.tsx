"use client";

import { useEffect, useState } from "react";

export interface Heading {
  id: string;
  text: string;
}

/** The parts of a page, with the one you're reading marked. */
export function Outline({ headings }: { headings: readonly Heading[] }) {
  const [here, setHere] = useState<string>();
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      const passed = headings.filter(({ id }) => {
        const heading = document.getElementById(id);
        return heading !== null && heading.getBoundingClientRect().top < line;
      });
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setHere((atEnd ? headings.at(-1) : passed.at(-1))?.id);
    };
    const soon = () => {
      frame ||= requestAnimationFrame(read);
    };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [headings]);

  return (
    <nav aria-label="On this page" className="text-sm">
      <p className="font-medium">On this page</p>
      <ul className="mt-3 border-l border-rule">
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={here === id ? "location" : undefined}
              className={`-ml-px block border-l py-1 pl-4 leading-5 transition-colors ${
                here === id ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
