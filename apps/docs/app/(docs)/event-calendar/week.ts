// A week at the guest house, written around whichever day it is.
import type { CalendarEvent } from "anwyn/event-calendar";

const two = (n: number): string => String(n).padStart(2, "0");

/** The visitor's own today, as "2026-12-24". */
export function todayHere(): string {
  const now = new Date();
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function daysOn(day: string, count: number): string {
  return new Date(Date.parse(`${day}T00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
}

/** Monday is 0. Weeks before and after are there too, so that turning the page finds something. */
export function weekAround(today: string): CalendarEvent[] {
  const monday = daysOn(today, -((new Date(`${today}T00:00Z`).getUTCDay() + 6) % 7));
  const day = (n: number): string => daysOn(monday, n);
  const at = (n: number, clock: string): string => `${day(n)}T${clock}`;
  const breakfasts = Array.from({ length: 70 }, (_, i): CalendarEvent => {
    const n = i - 35;
    const late = i % 7 > 4;
    return {
      id: `breakfast ${n}`,
      title: "Breakfast",
      start: at(n, late ? "08:30" : "08:00"),
      end: at(n, late ? "10:30" : "09:30"),
      tone: "straw",
      note: `${2 + ((n * n + 3) % 5)} guests`,
    };
  });
  return [
    ...breakfasts,
    { id: "harbour", title: "The Okafors, Harbour room", start: day(-1), end: day(3), tone: "slate" },
    { id: "loft", title: "Loft closed for painting", start: day(3), end: day(6), tone: "neutral", locked: true },
    { id: "market", title: "Island market", start: day(5), end: day(6), tone: "moss" },
    { id: "ferry-1", title: "Ferry in: Ines and Tom", start: at(0, "15:40"), end: at(0, "16:20"), tone: "slate" },
    { id: "linen", title: "Linen", start: at(1, "10:00"), end: at(1, "11:00"), tone: "neutral" },
    {
      id: "boiler",
      title: "Boiler visit",
      start: at(2, "10:30"),
      end: at(2, "12:00"),
      tone: "rust",
      note: "Ask Ewan about the valve",
    },
    { id: "rooms", title: "Turn rooms 2 and 4", start: at(2, "11:00"), end: at(2, "13:00"), tone: "neutral" },
    { id: "ferry-2", title: "Ferry in: the Lindqvists", start: at(3, "13:15"), end: at(3, "14:00"), tone: "slate" },
    {
      id: "walk",
      title: "Heather walk",
      start: at(3, "14:30"),
      end: at(3, "17:00"),
      tone: "heather",
      note: "Boots by the door",
    },
    { id: "eggs", title: "Eggs", start: at(4, "10:45"), end: at(4, "10:55"), tone: "straw" },
    { id: "wine", title: "Wine delivery", start: at(4, "11:30"), end: at(4, "12:15"), tone: "neutral" },
    { id: "supper", title: "Supper for nine", start: at(5, "17:30"), end: at(5, "20:00"), tone: "rust" },
    { id: "ferry-3", title: "Last ferry out", start: at(6, "14:00"), end: at(6, "14:30"), tone: "slate" },
    { id: "roof", title: "Roof survey", start: at(8, "10:00"), end: at(8, "12:00"), tone: "rust" },
    { id: "garden", title: "Garden club", start: day(9), end: day(12), tone: "moss" },
  ];
}
