"use client";

import { useState, type ReactElement } from "react";
import { Sidebar } from "anwyn/sidebar";
import "anwyn/sidebar.css";
import { SiteThemeSwitch } from "@/components/site-theme";
import { Arrivals, Calendar, Departures } from "./bookings";
import { dayName, rooms, today } from "./data";
import { KEY, setFolded, useKeptFolded } from "./fold";
import { Guests } from "./guests";
import { Messages, Photos, Room } from "./house";
import { groupsAt, titleOf } from "./menu";
import { Today } from "./today";

const pages: Record<string, () => ReactElement> = {
  today: Today,
  arrivals: Arrivals,
  departures: Departures,
  calendar: Calendar,
  guests: Guests,
  messages: Messages,
  photos: Photos,
};

export function Office() {
  const [at, setAt] = useState("today");
  const folded = useKeptFolded();
  const room = rooms.find((r) => r.id === at);
  const Page = pages[at];
  const go = (id: string) => {
    setAt(id);
    window.scrollTo(0, 0);
  };

  return (
    <div className="flex min-h-dvh flex-1 items-stretch">
      {/* On a phone the sidebar is only its button, laid over the top bar. */}
      <Sidebar
        className="max-md:top-1.5 max-md:z-20 max-md:ms-1.5 max-md:mt-1.5 max-md:w-0"
        label="Back office"
        groups={groupsAt(at, go)}
        remember={KEY}
        collapsed={folded}
        onCollapsedChange={setFolded}
        brand="Ashgrove"
        brandSmall={<span className="font-semibold">A</span>}
        end={
          <div className="flex items-center gap-2.5">
            <span
              className="grid size-10 flex-none place-items-center rounded-full bg-foreground/10 font-medium"
              aria-hidden="true"
            >
              M
            </span>
            <span>Morag</span>
          </div>
        }
      />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-rule bg-background px-4 max-md:pl-14 sm:px-8 sm:max-md:pl-16">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full hover:bg-foreground/5 max-md:hidden"
            aria-label={folded ? "Unfold the menu" : "Fold the menu"}
            title={folded ? "Unfold the menu" : "Fold the menu"}
            onClick={() => setFolded(!folded)}
          >
            <svg viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M2.5 3h11v10h-11zM6 3v10" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="truncate text-sm text-muted md:mr-auto">{dayName(today)}</p>
          <SiteThemeSwitch />
        </header>
        <main className="mx-auto max-w-4xl px-4 pt-8 pb-20 text-[0.9375rem] sm:px-8">
          <h1 className="text-3xl font-medium tracking-tight">{titleOf(at)}</h1>
          {room ? <Room key={room.id} id={room.id} /> : <Page />}
        </main>
      </div>
    </div>
  );
}
