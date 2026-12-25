"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Cite, SourceList, Sources, type Source } from "anwyn/sources";
import "anwyn/sources.css";

const items: Source[] = [
  {
    id: "timetable",
    title: "Winter timetable, Uig to Tarbert",
    href: "https://www.calmac.co.uk",
    text: "Friday: the last sailing leaves Tarbert at 20:00 and is due in Uig at 21:40.",
  },
  {
    id: "guests",
    title: "Notes for guests",
    site: "The guest house",
    text: "Come as late as you like. The porch light stays on, and the key is under the blue pot by the door.",
  },
  {
    id: "dogs",
    title: "Bringing a dog",
    site: "The guest house",
    text: "Dogs stay free in the Byre and the Boat Room. We keep towels by the back door for wet ones.",
  },
  {
    id: "road",
    title: "Trotternish road works",
    href: "https://www.traffic.gov.scot",
    text: "The A87 at Uig is open to one lane until the 16th. Allow ten minutes.",
  },
];

/** What a model might send: words, and marks for what they stand on. */
const answer =
  "Yes, the late boat works. It is due in Uig at 21:40 on Friday [timetable], and the house is twenty minutes up the road, or half an hour while the works last [road, timetable]. Nobody has to wait up for you: the porch light stays on and the key is under the blue pot [guests]. Fern can come too, and stays free in the Byre [dogs, guests].";

/** Words as they are, and marks as numbers. Half a mark at the end is held back until it's whole. */
function read(text: string): ReactNode[] {
  return text
    .replace(/\s*\[[^\]]*$/, "")
    .split(/\s*\[([^\]]+)\]/)
    .map((part, i) => (i % 2 === 0 ? <Fragment key={i}>{part}</Fragment> : <Cite key={i} ids={part.split(", ")} />));
}

export function SourcesDemo() {
  const [length, setLength] = useState(answer.length);
  const isGoing = length < answer.length;

  useEffect(() => {
    if (!isGoing) return;
    const timer = setInterval(() => setLength((n) => n + 4), 45);
    return () => clearInterval(timer);
  }, [isGoing]);

  return (
    <div className="mt-12 rounded-3xl border border-rule p-5 sm:p-9 [&>*]:mx-auto [&>*]:max-w-md">
      <Sources items={items} className="min-h-[24rem] leading-relaxed">
        <p>{read(answer.slice(0, length))}</p>
        <SourceList />
      </Sources>
      <button
        type="button"
        onClick={() => setLength(0)}
        className="mt-3 block min-h-11 w-full cursor-pointer text-start text-sm text-muted underline-offset-4 hover:underline"
      >
        Write it again
      </button>
    </div>
  );
}
