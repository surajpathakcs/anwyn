"use client";

import { useState, type ReactElement } from "react";
import { Sidebar, type SidebarGroup, type SidebarItem } from "anwyn/sidebar";
import "anwyn/sidebar.css";

const icon = (d: string): ReactElement => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d={d} strokeLinejoin="round" />
  </svg>
);

const icons = {
  today: icon("M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z"),
  bookings: icon("M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.500v3M10.500 2.500v3"),
  guests: icon(
    "M8 8a2.750 2.750 0 1 0 0-5.500A2.750 2.750 0 0 0 8 8ZM3 13.500c.5-2.500 2.500-3.500 5-3.500s4.500 1 5 3.500",
  ),
  rooms: icon("M2 13V4M2 10.500h12V13M14 10.500V9a2 2 0 0 0-2-2H7v3.500"),
  messages: icon("M2.500 3.500h11v7.500H7l-3 2.500V11H2.500z"),
  photos: icon("M2.500 3h11v10h-11zM3 12l3.500-4 3 3 1.500-1.500 2.500 2.500"),
};

const leaf = (id: string, label: string): Omit<SidebarItem, "items"> => ({ id, label });

const entries: SidebarItem[] = [
  { id: "today", label: "Today", icon: icons.today },
  {
    id: "bookings",
    label: "Bookings",
    icon: icons.bookings,
    items: [leaf("arrivals", "Arrivals"), leaf("departures", "Departures"), leaf("calendar", "Calendar")],
  },
  { id: "guests", label: "Guests", icon: icons.guests },
  {
    id: "rooms",
    label: "Rooms",
    icon: icons.rooms,
    items: [leaf("loft", "The Loft"), leaf("shore", "Shore Room"), leaf("garden", "Garden Room"), leaf("byre", "Byre")],
  },
  { id: "messages", label: "Messages", icon: icons.messages, badge: 3 },
  { id: "photos", label: "Photos", icon: icons.photos },
];

export function SidebarDemo() {
  const [at, setAt] = useState("arrivals");
  const [folded, setFolded] = useState(false);

  const live = (item: SidebarItem): SidebarItem => ({
    ...item,
    current: item.id === at,
    onSelect: () => setAt(item.id),
    items: item.items?.map(live),
  });
  const groups: SidebarGroup[] = [{ title: "The house", items: entries.map(live) }];
  const here = entries.flatMap((item) => [item, ...(item.items ?? [])]).find((item) => item.id === at);

  return (
    // The frame is the container the drawer's rule measures, and what it stays within.
    <div className="@container relative mt-12 flex h-[34rem] overflow-hidden rounded-3xl border border-rule bg-background">
      <Sidebar
        data-anwyn-contained=""
        label="Back office"
        groups={groups}
        collapsed={folded}
        onCollapsedChange={setFolded}
        brand="Ashgrove"
        brandSmall={<span className="font-semibold">A</span>}
        end={
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 flex-none place-items-center rounded-full bg-foreground/10 font-medium">
              M
            </span>
            <span>Morag</span>
          </div>
        }
      />
      <div className="min-w-0 flex-1 p-5">
        <button
          type="button"
          className="hidden min-h-10 rounded-full border border-rule px-4 @3xl:inline-block"
          aria-pressed={folded}
          onClick={() => setFolded(!folded)}
        >
          {folded ? "Unfold the menu" : "Fold the menu"}
        </button>
        <p className="mt-8 text-2xl font-medium tracking-[-0.02em]">{here?.label}</p>
        <p className="mt-2 max-w-sm leading-7 opacity-75">
          Two rooms to turn over before three. The ferry is running to time.
        </p>
      </div>
    </div>
  );
}
