"use client";

import { useEffect, useState } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Chart } from "anwyn/chart";
import "anwyn/chart.css";
import { Switch } from "anwyn/choice";
import "anwyn/choice.css";
import { Code } from "anwyn/code";
import "anwyn/code.css";
import { Input } from "anwyn/input";
import "anwyn/input.css";
import { Slider } from "anwyn/slider";
import "anwyn/slider.css";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";
import { brandOf, cssOf, hueColour, inkOn, paint, type Brand as Look } from "./brand-page";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const used = [12, 15, 14, 19, 23, 21, 26, 24, 31, 34, 33, 41];
const data = months.map((month, i) => ({ month, used: used[i] }));
const card = "min-w-0 rounded-[calc(var(--anwyn-radius,0.875rem)*1.5)] bg-background p-6 sm:p-8";

/** One colour and one corner size, set by hand, for everything on this page. */
export function Brand() {
  const [look, setLook] = useState<Look>({});
  const [hue, setHue] = useState(250);
  const [typed, setTyped] = useState("");
  const [seats, setSeats] = useState(12);
  const [paid, setPaid] = useState("year");
  const changed = look.colour !== undefined || look.round !== undefined;

  useEffect(() => paint(look), [look]);

  const write = (value: string) => {
    setTyped(value);
    const colour = brandOf(value);
    if (colour) setLook((was) => ({ ...was, colour, ink: inkOn(colour) }));
  };

  return (
    <div className="grid gap-4 rounded-[2rem] bg-foreground/[0.045] p-3 sm:gap-6 sm:p-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className={`${card} flex flex-col gap-7`}>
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
            className="home-hue mt-4"
            data-set={look.colour && !typed ? "" : undefined}
          />
        </div>
        <Input
          label="Or your own, such as #0a7d5a"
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
        <Code code={cssOf(look)} lang="css" className="min-w-0" />
        <div className="mt-auto flex min-h-11 items-center justify-between gap-4 text-sm text-muted">
          <p aria-live="polite">{changed ? "The whole page changed, dashboard too." : "Nothing set yet."}</p>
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

      <div className="grid min-w-0 gap-4 sm:gap-6">
        <div className={`${card} grid gap-7`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-2xl font-medium tracking-[-0.02em]">Your plan</h3>
            <Tabs
              label="How you pay"
              value={paid}
              onValueChange={setPaid}
              tabs={[
                { id: "month", label: "Monthly" },
                { id: "year", label: "Yearly" },
              ]}
            />
          </div>
          <Slider label="Seats" min={1} max={50} value={seats} onValueChange={setSeats} />
          <Switch label="Add seats as people join" hint="You pay only for the days they're used." defaultChecked />
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
            <p className="tabular-nums">
              <span className="text-2xl font-medium tracking-[-0.02em]">£{seats * (paid === "year" ? 8 : 10)}</span>
              <span className="text-muted"> a month</span>
            </p>
            <Button onClick={() => new Promise((done) => setTimeout(done, 900))}>Update plan</Button>
          </div>
        </div>
        <div className={card}>
          <h3 className="mb-6 text-2xl font-medium tracking-[-0.02em]">Seats in use</h3>
          <Chart
            kind="bar"
            standout="last"
            label="Seats in use by month"
            data={data}
            x="month"
            height={180}
            series={[{ id: "used", name: "Seats" }]}
          />
        </div>
      </div>
    </div>
  );
}
