"use client";

import { useState, useSyncExternalStore, type ReactElement } from "react";
import { Resizable, ResizablePanel } from "anwyn/resizable";
import "anwyn/resizable.css";

interface Letter {
  from: string;
  about: string;
  when: string;
  words: readonly string[];
}

const letters: readonly Letter[] = [
  {
    from: "Morag Sinclair",
    about: "The Loft in January",
    when: "Today",
    words: [
      "We'd like the Loft again if it's free, three nights from the 8th. The same as last year, with the window that sticks.",
      "Fergus is bringing the dog. She has grown, but she still sleeps under the table and nowhere else.",
      "Is the path to the shore open, or did the storm take it?",
    ],
  },
  {
    from: "Jonas Weber",
    about: "The late ferry",
    when: "Today",
    words: [
      "My train gets in at six, so I'll be on the last boat. Please don't wait up. If you leave the porch light on I'll find the key.",
    ],
  },
  {
    from: "Calum, boiler",
    about: "Monday, probably",
    when: "Tuesday",
    words: [
      "Part's come. I can do Monday if the road is clear, and Wednesday if it isn't. Keep it under two bar till then.",
    ],
  },
  {
    from: "Priya Nair",
    about: "Your soup",
    when: "Monday",
    words: [
      "My daughter has talked of nothing else since we got home. Would you part with the recipe? I promise not to open a guest house.",
    ],
  },
  {
    from: "The harbour office",
    about: "Moorings for the spring",
    when: "12 Dec",
    words: ["The two blue buoys nearest the slip are yours again from March. The green one has gone out to sea."],
  },
];

const folders = [
  { name: "Inbox", count: 5 },
  { name: "Bookings", count: 12 },
  { name: "Kitchen" },
  { name: "Sent" },
  { name: "Kept" },
];

const row =
  "flex w-full min-h-11 items-center gap-3 rounded-lg px-3 text-left -outline-offset-2 hover:bg-foreground/5 focus-visible:outline-2";

const NARROW = "(max-width: 40rem)";
const watchNarrow = (change: () => void): (() => void) => {
  const list = window.matchMedia(NARROW);
  list.addEventListener("change", change);
  return () => list.removeEventListener("change", change);
};

/** The guest house's letters: folders, letters, and the one that's open over a reply. */
export function ResizableDemo(): ReactElement {
  const [open, setOpen] = useState(0);
  const narrow = useSyncExternalStore(
    watchNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
  // On a phone the folders start folded away, until someone says otherwise.
  const [chosen, setFolded] = useState<boolean | null>(null);
  const folded = chosen ?? narrow;
  const letter = letters[open];

  return (
    <div className="mt-12">
      <div className="h-[30rem] overflow-hidden rounded-2xl border border-rule">
        <Resizable remember="docs-letters">
          <ResizablePanel
            label="Folders"
            defaultSize={22}
            min="7.5rem"
            collapsible
            collapsed={folded}
            onCollapsedChange={setFolded}
          >
            <ul className="p-2 text-[0.9375rem]">
              {folders.map((folder, i) => (
                <li
                  key={folder.name}
                  className={`flex min-h-10 items-center justify-between rounded-lg px-3 ${i === 0 ? "bg-foreground/5 font-medium" : "text-muted"}`}
                >
                  <span className="truncate">{folder.name}</span>
                  <span className="text-sm tabular-nums text-muted">{folder.count}</span>
                </li>
              ))}
            </ul>
          </ResizablePanel>

          <ResizablePanel label="Letters" defaultSize={33} min="6rem">
            <ul className="p-2 text-[0.9375rem]">
              {letters.map((one, i) => (
                <li key={one.from}>
                  <button
                    type="button"
                    aria-pressed={i === open}
                    className={`${row} py-2 aria-pressed:bg-foreground/5`}
                    onClick={() => setOpen(i)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{one.from}</span>
                      <span className="block truncate text-sm text-muted">{one.about}</span>
                    </span>
                    <span className="hidden shrink-0 self-start text-sm leading-6 text-muted sm:block">{one.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          </ResizablePanel>

          <ResizablePanel label="The open letter" min="6rem">
            <Resizable direction="column" remember="docs-reply">
              <ResizablePanel label="Letter" defaultSize={68} min={20}>
                <article className="p-5">
                  <h3 className="text-xl font-medium tracking-tight text-balance">{letter.about}</h3>
                  <p className="mt-1 text-sm text-muted">{letter.from}</p>
                  {letter.words.map((words) => (
                    <p key={words} className="mt-4 text-[0.9375rem] leading-7">
                      {words}
                    </p>
                  ))}
                </article>
              </ResizablePanel>
              <ResizablePanel label="Reply" min="3.5rem">
                <textarea
                  key={open}
                  aria-label={`Reply to ${letter.from}`}
                  placeholder={`Dear ${letter.from.split(/[ ,]/)[0]}`}
                  className="block h-full w-full resize-none bg-transparent p-5 leading-7 -outline-offset-2 placeholder:text-muted"
                />
              </ResizablePanel>
            </Resizable>
          </ResizablePanel>
        </Resizable>
      </div>
      <button
        type="button"
        className="mt-3 min-h-11 rounded-lg px-4 text-sm text-muted outline-offset-2 hover:bg-foreground/5 focus-visible:outline-2"
        onClick={() => setFolded(!folded)}
      >
        {folded ? "Show the folders" : "Hide the folders"}
      </button>
    </div>
  );
}

export function SnapDemo(): ReactElement {
  return (
    <div className="mt-6 h-40 overflow-hidden rounded-xl border border-rule">
      <Resizable>
        <ResizablePanel label="Tides" defaultSize={50} snap={[25, 75]} className="bg-foreground/5">
          <p className="p-4 text-muted">Tides</p>
        </ResizablePanel>
        <ResizablePanel label="Weather">
          <p className="p-4 text-muted">Weather</p>
        </ResizablePanel>
      </Resizable>
    </div>
  );
}
