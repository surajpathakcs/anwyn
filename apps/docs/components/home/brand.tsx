"use client";

import { useEffect, useState } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Switch } from "anwyn/choice";
import "anwyn/choice.css";
import { Code } from "anwyn/code";
import "anwyn/code.css";
import { Input } from "anwyn/input";
import "anwyn/input.css";
import { Slider } from "anwyn/slider";
import "anwyn/slider.css";
import { wait } from "./server";
import { brandOf, cssOf, hueColour, inkOn, paint, type Brand as Look } from "./brand-page";

/** One colour and one corner size, set by hand, for everything on this page. */
export function Brand() {
  const [look, setLook] = useState<Look>({});
  const [hue, setHue] = useState(250);
  const [typed, setTyped] = useState("");
  const changed = look.colour !== undefined || look.round !== undefined;

  useEffect(() => paint(look), [look]);

  const write = (value: string) => {
    setTyped(value);
    const colour = brandOf(value);
    if (colour) setLook((was) => ({ ...was, colour, ink: inkOn(colour) }));
  };

  return (
    <div className="flex h-full flex-col gap-6 rounded-[1.75rem] bg-code p-6 sm:p-8">
      <div>
        <label htmlFor="home-hue" className="font-medium">
          Colour
        </label>
        <input
          id="home-hue"
          type="range"
          min={0}
          max={359}
          value={hue}
          aria-valuetext={look.colour ? undefined : "Not set"}
          onPointerDown={() => setLook((was) => (was.colour ? was : { ...was, ...hueColour(hue) }))}
          onChange={(event) => {
            const next = Number(event.target.value);
            setHue(next);
            setTyped("");
            setLook((was) => ({ ...was, ...hueColour(next) }));
          }}
          className="home-hue mt-2"
          data-set={look.colour && !typed ? "" : undefined}
        />
      </div>
      <div className="grid items-end gap-6 sm:grid-cols-2">
        <Input
          label="Or your own, #0a7d5a"
          value={typed}
          onChange={(event) => write(event.target.value)}
          spellCheck={false}
          autoComplete="off"
        />
        <Slider
          label="Corners"
          min={0}
          max={24}
          value={look.round ?? 14}
          onValueChange={(round) => setLook((was) => ({ ...was, round }))}
          format={(value) => `${String(value)}px`}
        />
      </div>
      {/* So the change is seen here too, and not only further up. */}
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-rule pt-6">
        <Switch label="Send a weekly summary" defaultChecked />
        <Button onClick={() => wait(900)}>Save changes</Button>
      </div>
      <Code code={cssOf(look)} lang="css" className="min-h-32 min-w-0" />
      <div className="mt-auto flex min-h-11 items-center justify-between gap-4 text-muted">
        <p aria-live="polite">{changed ? "The whole page changed, sign-up too." : "Nothing set yet."}</p>
        {changed ? (
          <button
            type="button"
            onClick={() => {
              setLook({});
              setTyped("");
            }}
            className="min-h-11 cursor-pointer px-2 text-foreground underline decoration-rule underline-offset-4 hover:decoration-current"
          >
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}
