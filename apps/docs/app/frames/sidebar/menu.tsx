// The sidebar's entries, with their small drawings.
import type { ReactElement } from "react";
import type { SidebarGroup, SidebarItem } from "anwyn/sidebar";
import { rooms, unread } from "./data";

const icon = (d: string): ReactElement => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d={d} strokeLinejoin="round" />
  </svg>
);

const entries: { title: string; items: SidebarItem[] }[] = [
  {
    title: "The house",
    items: [
      { id: "today", label: "Today", icon: icon("M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z") },
      {
        id: "bookings",
        label: "Bookings",
        icon: icon("M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3"),
        items: [
          { id: "arrivals", label: "Arrivals" },
          { id: "departures", label: "Departures" },
          { id: "calendar", label: "Calendar" },
        ],
      },
      {
        id: "guests",
        label: "Guests",
        icon: icon("M8 8a2.75 2.75 0 1 0 0-5.5A2.75 2.75 0 0 0 8 8ZM3 13.5c.5-2.5 2.5-3.5 5-3.5s4.5 1 5 3.5"),
      },
      {
        id: "rooms",
        label: "Rooms",
        icon: icon("M2 13V4M2 10.5h12V13M14 10.5V9a2 2 0 0 0-2-2H7v3.5"),
        items: rooms.map(({ id, name }) => ({ id, label: name })),
      },
    ],
  },
  {
    title: "Keeping up",
    items: [
      { id: "messages", label: "Messages", icon: icon("M2.5 3.5h11V11H7l-3 2.5V11H2.5z"), badge: unread },
      { id: "photos", label: "Photos", icon: icon("M2.5 3h11v10h-11zM3 12l3.5-4 3 3 1.5-1.5 2.5 2.5") },
    ],
  },
];

export const titleOf = (id: string): string =>
  entries.flatMap((group) => group.items.flatMap((item) => [item, ...(item.items ?? [])])).find((i) => i.id === id)!
    .label;

/** The entries with the current one marked, each opening its page. */
export function groupsAt(at: string, go: (id: string) => void): SidebarGroup[] {
  const live = (item: SidebarItem): SidebarItem => ({
    ...item,
    current: item.id === at,
    onSelect: () => go(item.id),
    items: item.items?.map(live),
  });
  return entries.map((group) => ({ title: group.title, items: group.items.map(live) }));
}
