"use client";

import { useRef, useState, type PointerEvent } from "react";

const projects = [
  { name: "Quiraing", kind: "Book", year: "2026", href: "#quiraing", photo: "/samples/p1018.jpg" },
  { name: "Low Water", kind: "Exhibition", year: "2026", href: "#low-water", photo: "/samples/p1050.jpg" },
  { name: "Above Namche", kind: "Magazine", year: "2025", href: "#above-namche", photo: "/samples/p29.jpg" },
  { name: "Lysefjord", kind: "Film", year: "2024", href: "#lysefjord", photo: "/samples/p1015.jpg" },
  { name: "Rain Country", kind: "Prints", year: "2023", href: "#rain-country", photo: "/samples/p1039.jpg" },
];

/** Projects as big names. A picture of the one you point at follows the mouse. */
export function ProjectList() {
  const frame = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  const [last, setLast] = useState(0);

  const follow = (event: PointerEvent<HTMLElement>): void => {
    const el = frame.current;
    if (!el || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    el.style.translate = `${event.clientX - box.left}px ${event.clientY - box.top}px`;
  };
  const show = (index: number): void => {
    setShown(index);
    setLast(index);
  };

  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <h2 className="text-lg text-muted-foreground">Selected work</h2>
      <div className="relative mt-8" onPointerMove={follow} onPointerLeave={() => setShown(null)}>
        <ul className="border-t border-border">
          {projects.map(({ name, kind, year, href, photo }, i) => (
            <li key={name} className="border-b border-border">
              <a
                href={href}
                onPointerEnter={() => show(i)}
                className={`block py-5 transition-opacity duration-300 sm:py-7 ${shown === null || shown === i ? "" : "opacity-25"}`}
              >
                <img src={photo} alt="" className="mb-4 aspect-4/3 w-full rounded-xl object-cover sm:hidden" />
                <span className="flex items-baseline justify-between gap-6">
                  <span className="text-[clamp(2.25rem,7.5vw,6.5rem)] leading-none font-medium tracking-[-0.05em]">
                    {name}
                  </span>
                  <span className="shrink-0 text-right text-[0.9375rem] text-muted-foreground tabular-nums">
                    {kind}, {year}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {/* The frame stays under the mouse; the pictures ride past inside it like floors past a lift. */}
        <div
          ref={frame}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 hidden transition-[translate] duration-500 ease-out motion-reduce:transition-none sm:block"
        >
          <div
            className={`h-80 w-64 -translate-1/2 overflow-hidden rounded-xl transition-[scale,opacity] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${shown === null ? "scale-75 opacity-0" : ""}`}
          >
            <div
              className="transition-[translate] duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
              style={{ translate: `0 ${last * -20}rem` }}
            >
              {projects.map(({ name, photo }) => (
                <img key={name} src={photo} alt="" className="h-80 w-full object-cover" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
