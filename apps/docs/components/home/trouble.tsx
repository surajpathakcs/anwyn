"use client";

import { useEffect, useRef, useState } from "react";
import { bringIntoView, Live } from "./live";
import { setScene, type Scene } from "./scenes";

const account = "/templates/account";
const troubles: readonly { name: string; about: string; path: string; scene: Scene }[] = [
  {
    name: "A payment fails",
    about: "Billing says what happened, how long they have, and how to put it right.",
    path: `${account}/settings/billing`,
    scene: "late",
  },
  {
    name: "The card is declined",
    about: "Press Pay. Their order stays, and the second try goes through.",
    path: `${account}/pay?plan=team&every=month`,
    scene: "declined",
  },
  {
    name: "The session ends",
    about: "They sign in where they are, and keep what they were typing.",
    path: `${account}/settings`,
    scene: "ended",
  },
  {
    name: "The wrong person opens an invite",
    about: "It says who the invite is for, and how to change account.",
    path: `${account}/join?invite=someone`,
    scene: "settled",
  },
];

/** The flow, opened on the thing that went wrong. It loads when it's nearly on the screen. */
export function Trouble() {
  const [at, setAt] = useState(0);
  const [round, setRound] = useState(0);
  /** How often a visitor has chosen one. */
  const [chosen, setChosen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const { name, path } = troubles[at];

  const open = (i: number): void => {
    setScene(troubles[i].scene);
    setAt(i);
    setChosen((n) => n + 1);
    setRound((n) => n + 1);
  };

  // On a phone it's under the list and out of sight. The list changes height for a moment, so once more when it's done.
  useEffect(() => {
    const frame = box.current;
    if (!chosen || !frame) return;
    bringIntoView(frame);
    const timer = setTimeout(() => bringIntoView(frame), 700);
    return () => clearTimeout(timer);
  }, [chosen]);

  useEffect(() => {
    if (!box.current || chosen) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        setScene(troubles[0].scene);
        setRound((n) => n || 1);
      },
      { rootMargin: "200px" },
    );
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [chosen]);

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <ul className="self-start border-t border-rule">
        {troubles.map((trouble, i) => (
          <li key={trouble.name} className="border-b border-rule">
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => open(i)}
              className="w-full cursor-pointer py-5 text-left text-xl tracking-[-0.02em] text-muted transition-colors duration-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground aria-pressed:text-foreground"
            >
              {trouble.name}
              <span
                className={`grid transition-[grid-template-rows,opacity] duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${i === at ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
              >
                <span className="overflow-hidden text-base leading-7 tracking-normal text-muted">
                  <span className="block pt-2">{trouble.about}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div ref={box} className="h-[min(46rem,calc(100svh-6.5rem))] min-h-[34rem] min-w-0 scroll-mt-18 scroll-mb-4">
        {round > 0 ? (
          <Live
            key={round}
            src={path}
            title={`${name}, running`}
            className="rounded-2xl border border-rule sm:rounded-[1.75rem]"
          />
        ) : null}
      </div>
    </div>
  );
}
