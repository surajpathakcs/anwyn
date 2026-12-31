"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { composer, foldsOf, guides, parts, type Entry, type Fold } from "./contents";

const row = "block rounded-md px-3 py-1.5 leading-5 transition-colors";
const plain = "text-muted hover:text-foreground";

const Arrow = ({ isOpen }: { isOpen: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden="true"
    className={`size-3.5 shrink-0 fill-none stroke-current opacity-60 transition-transform duration-200 motion-reduce:transition-none ${
      isOpen ? "rotate-90" : ""
    }`}
  >
    <path d="m6 3.5 4.5 4.5L6 12.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Every page about the library: the guides, then its parts from small to big. Only the part you're in is open. */
export function PieceNav({ onGo }: { onGo?: () => void }) {
  const path = usePathname();
  const here = useRef<HTMLAnchorElement>(null);
  const own = foldsOf(path);

  // Those you opened stay open while you look around, and the ones you arrive in open.
  const [opened, setOpened] = useState(own);
  const [seen, setSeen] = useState(path);
  if (path !== seen) {
    setSeen(path);
    setOpened([...new Set([...opened, ...own])]);
  }
  const toggle = (id: string) =>
    setOpened(opened.includes(id) ? opened.filter((each) => each !== id) : [...opened, id]);

  // Arriving from a search or a link, the page's own line may be out of sight.
  useEffect(() => {
    const line = here.current;
    const box = line?.closest("[data-nav-scroll]");
    if (!line || !box) return;
    const { top, bottom } = line.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    if (top < frame.top || bottom > frame.bottom) box.scrollTop += top - frame.top - frame.height / 3;
  }, [path]);

  const page = ({ href, name }: Entry, look = plain) => (
    <li key={href}>
      <Link
        ref={path === href ? here : undefined}
        href={href}
        onClick={onGo}
        aria-current={path === href ? "page" : undefined}
        className={`${row} ${path === href ? "bg-accent/10 font-medium text-foreground" : look}`}
      >
        {name}
      </Link>
    </li>
  );

  const fold = ({ id, name, entries, folds = [] }: Fold, isPart = false) => {
    const isOpen = opened.includes(id);
    return (
      <li key={id}>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`menu-${id}`}
          onClick={() => toggle(id)}
          className={`${row} flex w-full cursor-pointer items-center justify-between text-left ${
            isPart ? "font-medium hover:bg-code" : isOpen || own.includes(id) ? "text-foreground" : plain
          }`}
        >
          {name}
          <Arrow isOpen={isOpen} />
        </button>
        <div
          id={`menu-${id}`}
          className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none ${
            isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
          }`}
        >
          <ul className="ml-3 min-h-0 overflow-hidden border-l border-rule pl-1">
            {entries.map((entry) => page(entry))}
            {folds.map((each) => fold(each))}
          </ul>
        </div>
      </li>
    );
  };

  return (
    <nav aria-label="Docs" className="text-sm">
      <h2 className="px-3 pb-1.5 font-medium">Start here</h2>
      <ul className="mb-6">{guides.map((entry) => page(entry))}</ul>
      <ul className="space-y-1">
        {parts.map((part) => fold(part, true))}
        {page(composer, "font-medium hover:bg-code")}
      </ul>
    </nav>
  );
}
