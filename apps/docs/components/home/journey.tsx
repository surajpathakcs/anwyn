"use client";

import { useState } from "react";
import { Live } from "./live";
import { setScene, type Scene } from "./scenes";

const account = "/templates/account";
const steps: readonly { name: string; path: string; scene?: Scene }[] = [
  { name: "Sign up", path: account, scene: "start" },
  { name: "Set up", path: `${account}/welcome`, scene: "steps" },
  { name: "Team", path: `${account}/settings/team`, scene: "settled" },
  { name: "Billing", path: `${account}/settings/billing`, scene: "settled" },
  { name: "Your app", path: "/templates/admin" },
];

/** Sign-up to paid, running. Its steps open on their own, and follow a visitor who goes through it by hand. */
export function Journey() {
  const [at, setAt] = useState(0);
  /** What the frame was opened on, and how often, so pressing a step again starts it again. */
  const [opened, setOpened] = useState({ path: account, round: 0 });

  const follow = (path: string): void => {
    const found = steps.findIndex((step) => step.path === path);
    if (found >= 0) setAt(found);
  };

  return (
    <div>
      <ol className="mx-auto mb-6 grid max-w-3xl grid-cols-5 gap-2 px-3 sm:mb-8 sm:gap-4">
        {steps.map(({ name, path, scene }, i) => (
          <li key={name}>
            <button
              type="button"
              aria-current={i === at ? "step" : undefined}
              onClick={() => {
                if (scene) setScene(scene);
                setAt(i);
                setOpened(({ round }) => ({ path, round: round + 1 }));
              }}
              className="group w-full cursor-pointer pb-2 text-left text-sm text-muted transition-colors duration-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground aria-[current]:text-foreground sm:text-base"
            >
              <span
                aria-hidden="true"
                className="relative mb-3 block h-0.5 overflow-hidden rounded-full bg-foreground/12 transition-colors group-hover:bg-foreground/25"
              >
                <span
                  className={`absolute inset-0 origin-left bg-(--anwyn-brand,var(--foreground)) transition-transform duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${i <= at ? "" : "scale-x-0"}`}
                />
              </span>
              {name}
            </button>
          </li>
        ))}
      </ol>
      <p className="mx-auto mb-3 max-w-3xl px-3 text-center text-sm text-muted">
        Farland is made up, and stands where your product goes. Go through it, or press a step.
      </p>
      <Live
        key={opened.round}
        src={opened.path}
        title={`${steps[at].name}, running`}
        onPath={follow}
        className="rounded-2xl border border-rule shadow-[0_40px_90px_-40px_rgb(0_0_0/0.35)] sm:rounded-[1.75rem]"
      />
    </div>
  );
}
