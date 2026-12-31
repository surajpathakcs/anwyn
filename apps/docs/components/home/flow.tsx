"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { inside } from "@/account/base";
import { bringIntoView, Live } from "./live";
import { setScene, type Scene } from "./scenes";
import { useNear } from "./use-near";

interface Stop {
  name: string;
  path: string;
  scene?: Scene;
}

const account = "/templates/account";
const steps: readonly Stop[] = [
  { name: "Sign up", path: account, scene: "start" },
  { name: "Set up", path: `${account}/welcome`, scene: "steps" },
  { name: "Team", path: `${account}/settings/team`, scene: "settled" },
  { name: "Billing", path: `${account}/settings/billing`, scene: "settled" },
  { name: "Your app", path: inside, scene: "settled" },
];
const troubles: readonly (Stop & { about: string })[] = [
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

/**
 * A product from sign-up to paid, running, and the ways it can go wrong. Its steps open on their own, and follow a
 * visitor who goes through it by hand. `children` is what is said about it.
 */
export function Flow({ children }: { children: ReactNode }) {
  const [at, setAt] = useState(steps[0]);
  /** What the frame was opened on, and how often, so pressing one again starts it again. */
  const [opened, setOpened] = useState({ stop: steps[0], round: 0 });
  const box = useRef<HTMLDivElement>(null);
  const isNear = useNear(box, "600px");
  const step = steps.indexOf(at);

  const open = (stop: Stop): void => {
    if (stop.scene) setScene(stop.scene);
    setAt(stop);
    setOpened(({ round }) => ({ stop, round: round + 1 }));
  };
  const follow = (path: string): void => {
    // The page that a trouble is shown on may also be a step.
    if (path === opened.stop.path.split("?")[0]) setAt(opened.stop);
    else
      setAt(
        (was) =>
          steps.find((one) => one.path === path || (one.path === inside && path.startsWith(`${inside}/`))) ?? was,
      );
  };

  // On a phone the list is under the frame. It changes height for a moment, so once more when that's done.
  useEffect(() => {
    const frame = box.current;
    if (!opened.round || !frame) return;
    bringIntoView(frame);
    const timer = setTimeout(() => bringIntoView(frame), 500);
    return () => clearTimeout(timer);
  }, [opened.round]);

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div>{children}</div>

      <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <ol className="mb-5 grid grid-cols-5 gap-2 sm:gap-4">
          {steps.map((one, i) => (
            <li key={one.name}>
              <button
                type="button"
                aria-current={one === at ? "step" : undefined}
                onClick={() => open(one)}
                className="group flex h-full min-h-11 w-full cursor-pointer flex-col text-left text-sm text-muted transition-colors duration-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground aria-[current]:text-foreground sm:text-base"
              >
                <span
                  aria-hidden="true"
                  className="relative mb-3 block h-0.5 w-full shrink-0 overflow-hidden rounded-full bg-foreground/12 transition-colors group-hover:bg-foreground/25"
                >
                  <span
                    className={`absolute inset-0 origin-left bg-(--anwyn-brand,var(--foreground)) transition-transform duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${i <= step ? "" : "scale-x-0"}`}
                  />
                </span>
                {one.name}
              </button>
            </li>
          ))}
        </ol>
        <div ref={box} className="h-[min(46rem,calc(100svh-6.5rem))] min-h-[34rem] scroll-mt-18 scroll-mb-4">
          {isNear ? (
            <Live
              key={opened.round}
              src={opened.stop.path}
              title={`${at.name}, running`}
              onPath={follow}
              className="rounded-2xl border border-edge sm:rounded-[1.75rem]"
            />
          ) : null}
        </div>
      </div>

      <div className="self-end">
        <h3 className="text-lg font-medium tracking-[-0.02em]">When it goes wrong</h3>
        <ul className="mt-3 border-t border-rule">
          {troubles.map((trouble) => (
            <li key={trouble.name} className="border-b border-rule">
              <button
                type="button"
                aria-pressed={trouble === at}
                onClick={() => open(trouble)}
                className="w-full cursor-pointer py-3.5 text-left text-lg tracking-[-0.02em] text-muted transition-colors duration-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground aria-pressed:text-foreground"
              >
                {trouble.name}
                <span
                  className={`grid transition-[grid-template-rows,opacity] duration-360 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:transition-none ${trouble === at ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <span className="overflow-hidden text-base leading-7 tracking-normal text-muted">
                    <span className="block pt-1">{trouble.about}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
