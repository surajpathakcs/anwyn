"use client";

import Image from "next/image";
import { useState } from "react";
import { Dock, type DockItem } from "anwyn/dock";
import "anwyn/dock.css";
import { Book, Chart, Hills, Kettle, Key, Lens, Letter, Night } from "./icons";

const things = [
  { id: "kettle", label: "Kitchen", said: "The kettle is on.", icon: <Kettle /> },
  { id: "key", label: "Rooms", said: "Four rooms, one still free.", icon: <Key /> },
  { id: "hills", label: "Walks", said: "Boots by the back door.", icon: <Hills /> },
  { id: "map", label: "Map", said: "The map of the north end.", icon: <Chart /> },
  { id: "book", label: "Guest book", said: "Sign it before you go.", icon: <Book /> },
  { id: "camera", label: "Photos", said: "Last week's photos.", icon: <Lens /> },
  { id: "post", label: "Post", said: "Three letters waiting for guests.", icon: <Letter /> },
  { id: "moon", label: "Tonight", said: "Clear after ten. Good for stars.", icon: <Night /> },
];

const line = (d: string) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

const tools = [
  { id: "home", label: "Home", tint: "#2f7d5b", icon: line("M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5") },
  { id: "work", label: "Work", tint: "#3568d4", icon: line("M4 8h16v11H4zM9 8V5h6v3M4 13h16") },
  { id: "words", label: "Writing", tint: "#c4622d", icon: line("M5 19l1-4L16.5 4.5l3 3L9 18zM14 7l3 3") },
  { id: "mail", label: "Write to me", tint: "#7a4fc0", icon: line("M4 6h16v12H4zM4 7l8 6 8-6"), apart: true },
];

export function HouseDemo() {
  const [chosen, setChosen] = useState("key");
  const [said, setSaid] = useState("Point along the row, then choose one.");
  const items: DockItem[] = things.map(({ id, label, said: words, icon }) => ({
    id,
    label,
    icon,
    current: id === chosen,
    apart: id === "post",
    badge: id === "post" ? 3 : undefined,
    onSelect: () => {
      setChosen(id);
      setSaid(words);
    },
  }));
  return (
    <figure className="relative isolate mt-12 flex aspect-[4/5] flex-col items-center justify-end overflow-hidden rounded-3xl bg-[#22332a] p-3 sm:aspect-[16/9] sm:p-7">
      <Image
        src="/samples/p1018.jpg"
        alt=""
        fill
        loading="eager"
        sizes="(min-width: 832px) 784px, 100vw"
        className="-z-20 object-cover"
      />
      <div className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-linear-to-b from-black/50 to-transparent" />
      <figcaption
        aria-live="polite"
        className="absolute inset-x-6 top-7 text-center text-xl font-medium text-balance text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.5)] sm:text-2xl"
      >
        {said}
      </figcaption>
      <Dock label="The house" items={items} />
    </figure>
  );
}

export function SideDemo() {
  const [chosen, setChosen] = useState("home");
  return (
    <div className="relative isolate mt-6 flex justify-start overflow-hidden rounded-3xl px-5 py-20 sm:px-7">
      <Image
        src="/samples/p1015-wide.jpg"
        alt=""
        fill
        sizes="(min-width: 832px) 784px, 100vw"
        className="-z-10 object-cover"
      />
      <Dock
        side="left"
        label="Pages"
        items={tools.map((tool) => ({ ...tool, current: tool.id === chosen, onSelect: () => setChosen(tool.id) }))}
      />
    </div>
  );
}
