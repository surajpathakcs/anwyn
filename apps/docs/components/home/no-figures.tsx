"use client";

import { useState } from "react";
import { Alert } from "anwyn/alert";
import "anwyn/alert.css";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Empty } from "anwyn/empty";
import "anwyn/empty.css";
import { Skeleton } from "anwyn/skeleton";
import "anwyn/skeleton.css";
import { Figure, Figures } from "./figures";
import { ask, type Mode } from "./server";

/** What stands where the revenue would be while it's on its way, didn't come, or isn't there yet. */
export function NoFigures({ mode }: { mode: Exclude<Mode, "working"> }) {
  const [isMended, setIsMended] = useState(false);

  if (mode === "slow")
    return (
      <Skeleton loading label="Loading revenue" className="h-full">
        <Figures />
      </Skeleton>
    );
  if (mode === "empty")
    return (
      <Figure amount="£0">
        <Empty picture="chart" title="No revenue yet" text="Your first month starts with your first invoice." />
      </Figure>
    );
  if (isMended)
    // The button that was pressed has gone, so this is where a keyboard carries on.
    return (
      <div ref={(el) => el?.focus({ preventScroll: true })} tabIndex={-1} className="h-full outline-none">
        <Figures />
      </div>
    );
  return (
    <Figure amount="–">
      <Alert
        tone="bad"
        title="Revenue didn’t load"
        live="off"
        action={
          <Button
            variant="soft"
            onClick={async () => {
              await ask(mode, 1);
              setIsMended(true);
            }}
          >
            Try again
          </Button>
        }
      >
        Your figures are safe. We couldn’t reach them.
      </Alert>
    </Figure>
  );
}
