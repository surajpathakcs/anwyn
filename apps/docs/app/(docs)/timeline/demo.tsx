"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { Timeline, type TimelineItem } from "anwyn/timeline";
import "anwyn/timeline.css";

// The marks and the years are drawn on the page's own ground.
const paper = { "--anwyn-timeline-paper": "var(--background)" } as CSSProperties;

const career: TimelineItem[] = [
  {
    id: "ferry",
    year: "2026",
    when: "Since April",
    title: "A year on the ferry",
    place: "Uig to Tarbert",
    text: "The same crossing twice a week, in every weather, for a book about the people who make it.",
    detail: "Forty-six crossings so far. The best light has come on the days I nearly stayed at home.",
  },
  {
    id: "rooms",
    year: "2026",
    when: "January",
    title: "Pictures for four rooms",
    place: "The guest house, Staffin",
    text: "One large print over each bed, all taken within a mile of it.",
  },
  {
    id: "show",
    year: "2024",
    when: "August",
    title: "First show on the island",
    place: "Village hall, Portree",
    text: "Thirty prints hung with clips and string. Most of the people in them came.",
    media: (
      <Image
        src="/samples/p29.jpg"
        alt="Bare slopes and snow under a high peak"
        width={1200}
        height={800}
        sizes="34rem"
      />
    ),
  },
  {
    id: "school",
    year: "2024",
    when: "February",
    title: "Taught the school a darkroom",
    text: "Nine pupils, one enlarger and a cupboard with the gaps taped over.",
  },
  {
    id: "books",
    year: "2023",
    when: "Spring",
    title: "Went out on my own",
    place: "Staffin, Skye",
    text: "Books and long stories about places, for publishers and for the people who live there.",
    detail: "The first year paid for itself in November, which is later than I had hoped and sooner than I had feared.",
  },
  {
    id: "cover",
    year: "2021",
    when: "October",
    title: "A first cover",
    place: "The Northern Review",
    text: "A shepherd shutting a gate in sleet. It took four seconds and three winters.",
  },
  {
    id: "staff",
    year: "2019",
    when: "September",
    title: "Staff photographer",
    place: "The Northern Review",
    text: "A desk in Inverness that I hardly ever sat at.",
  },
  {
    id: "editor",
    year: "2019",
    when: "Until August",
    title: "Picture editor",
    place: "Harbour Press",
    text: "Chose and printed the pictures for a dozen books. Learned what to leave out.",
  },
];

export function CareerDemo() {
  return <Timeline className="mt-12" style={paper} label="Eight years, newest first" items={career} />;
}

const changes: TimelineItem[] = [
  { id: "online", year: "v2.1", title: "Book a room online", text: "Pick your nights and see the price at once." },
  { id: "dogs", year: "v2.1", title: "Say you're bringing a dog", text: "We'll put a bed and a towel by the door." },
  { id: "tides", year: "v2.0", title: "Tide times on every page", text: "For the causeway, so nobody gets caught." },
  { id: "first", year: "v1.0", title: "A page with our telephone number", text: "It did the job for six years." },
];

export function ChangelogDemo() {
  return <Timeline className="mt-6" style={paper} label="Changes to the guest house's site" items={changes} />;
}
