"use client";

import { useRef, useState } from "react";
import type { PageTransitionKind } from "anwyn/page-transition";

const kinds: { kind: PageTransitionKind; name: string }[] = [
  { kind: "rise", name: "Rise" },
  { kind: "bend", name: "Bend" },
  { kind: "open", name: "Open" },
  { kind: "diagonal", name: "Diagonal" },
  { kind: "sweep", name: "Sweep" },
  { kind: "cover", name: "Cover" },
  { kind: "scribble", name: "Scribble" },
];

/** A small site in a frame of its own. Choosing a kind plays it. */
export function PageTransitionDemo() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [chosen, setChosen] = useState<PageTransitionKind>("rise");

  const play = (kind: PageTransitionKind): void => {
    setChosen(kind);
    frame.current?.contentWindow?.postMessage({ kind }, location.origin);
  };

  return (
    <div className="mt-12 lg:-mx-24">
      <iframe
        ref={frame}
        src="/frames/page-transition/skye"
        title="A sample site with page transitions"
        className="aspect-[4/5] w-full rounded-3xl bg-[#22332a] sm:aspect-[16/10]"
      />
      <div role="group" aria-label="Transition" className="mt-5 flex flex-wrap justify-center gap-1">
        {kinds.map(({ kind, name }) => (
          <button
            key={kind}
            type="button"
            aria-pressed={kind === chosen}
            onClick={() => play(kind)}
            className="rounded-full px-4 py-2 text-[15px] text-muted transition-colors hover:text-foreground focus-visible:outline-2 aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
