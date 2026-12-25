"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { Links, Node, type LinksShape, type NodeLink } from "anwyn/links";
import "anwyn/links.css";

const card =
  "rounded-2xl border border-black/8 bg-white shadow-[0_1px_2px_rgb(60_48_30/0.06),0_10px_24px_-14px_rgb(60_48_30/0.28)] dark:border-white/10 dark:bg-[#242320] dark:shadow-[0_12px_28px_-14px_rgb(0_0_0/0.7)]";

function Thing({ id, title, children }: { id: string; title: string; children: ReactNode }): ReactElement {
  return (
    <Node id={id} name={title} pull className={`${card} px-3 py-2.5 sm:px-4 sm:py-3`}>
      <p className="text-[0.8125rem] leading-snug font-medium sm:text-sm">{title}</p>
      <p className="mt-0.5 text-xs leading-snug text-[#6a665e] dark:text-[#a19d94]">{children}</p>
    </Node>
  );
}

const button =
  "min-h-11 rounded-full border border-current/20 px-4 text-sm hover:bg-current/5 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40";

/** How a booking comes about. */
export function BookingDemo(): ReactElement {
  const [cut, setCut] = useState(false);
  const links: readonly NodeLink[] = [
    { from: "site", to: "house", flow: true },
    { from: "phone", to: "house" },
    { from: "agent", to: "house", flow: true },
    { from: "house", to: "calendar", flow: true },
    { from: "house", to: "kitchen", state: cut ? "failed" : "idle", flow: true },
    { from: "house", to: "letter", flow: true },
  ];
  return (
    <div className="mt-12">
      <Links
        links={links}
        className="grid grid-cols-3 gap-x-3 gap-y-16 sm:grid-cols-[1fr_1.15fr_1fr] sm:gap-x-24 sm:gap-y-0"
      >
        <div className="col-span-3 grid grid-cols-3 items-end gap-3 sm:col-span-1 sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-6">
          <Thing id="site" title="The website">
            Most of them
          </Thing>
          <Thing id="phone" title="The phone">
            Before six
          </Thing>
          <Thing id="agent" title="A travel agent">
            From abroad
          </Thing>
        </div>
        <Node
          id="house"
          name="The guest house"
          pull
          className={`${card} col-span-3 mx-auto w-52 overflow-hidden p-1.5 sm:col-span-1 sm:my-8 sm:w-full`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture */}
          <img
            src="/samples/p1018.jpg"
            alt=""
            draggable={false}
            className="aspect-[4/3] w-full rounded-[0.7rem] object-cover"
          />
          <div className="px-2.5 pt-3 pb-2">
            <p className="font-medium">The guest house</p>
            <p className="mt-0.5 text-xs text-[#6a665e] dark:text-[#a19d94]">Garden Room, two nights in May</p>
          </div>
        </Node>
        <div className="col-span-3 grid grid-cols-3 items-start gap-3 sm:col-span-1 sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-6">
          <Thing id="calendar" title="The calendar">
            Two nights gone
          </Thing>
          <Thing id="kitchen" title="The kitchen">
            {cut ? "Hasn't heard" : "Eggs for two"}
          </Thing>
          <Thing id="letter" title="A letter">
            Sent to the guest
          </Thing>
        </div>
      </Links>
      <div className="mt-10 flex items-center gap-4">
        <button type="button" className={button} aria-pressed={cut} onClick={() => setCut(!cut)}>
          {cut ? "Tie it again" : "Cut a thread"}
        </button>
        <p className="text-sm text-[#6a665e] dark:text-[#a19d94]">Or pull at a card and let go.</p>
      </div>
    </div>
  );
}

const shapes: readonly LinksShape[] = ["thread", "curve", "step"];

export function ShapesDemo(): ReactElement {
  const [shape, setShape] = useState<LinksShape>("curve");
  const chip = `${card} grid min-h-11 place-items-center px-4 text-sm`;
  return (
    <div className="mt-6">
      <Links
        shape={shape}
        links={[
          { from: "ask", to: "rooms", label: "is it free?" },
          { from: "ask", to: "prices", state: "busy" },
        ]}
        className="flex items-center justify-between py-6"
      >
        <Node id="ask" name="Your page" className={chip}>
          Your page
        </Node>
        <div className="flex flex-col gap-14">
          <Node id="rooms" name="Rooms" className={chip}>
            Rooms
          </Node>
          <Node id="prices" name="Prices" className={chip}>
            Prices
          </Node>
        </div>
      </Links>
      <div className="mt-2 flex gap-2">
        {shapes.map((name) => (
          <button
            key={name}
            type="button"
            className={`${button} aria-pressed:bg-current/8`}
            aria-pressed={shape === name}
            onClick={() => setShape(name)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
