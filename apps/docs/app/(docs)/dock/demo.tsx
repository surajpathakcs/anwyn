"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Dock, type DockItem } from "anwyn/dock";
import "anwyn/dock.css";

const tile = (ground: string, drawing: ReactNode) => (
  <svg viewBox="0 0 48 48">
    <rect width="48" height="48" fill={ground} />
    <g fill="none" stroke="#f7f4ec" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {drawing}
    </g>
  </svg>
);

const things = [
  {
    id: "kettle",
    label: "Kitchen",
    said: "The kettle is on.",
    icon: tile("#8a6a52", <path d="M15 22h18l2 13H13zM18 22c0-8 12-8 12 0M34 26l6-4M22 17h4" />),
  },
  {
    id: "key",
    label: "Rooms",
    said: "Four rooms, one still free.",
    icon: tile("#4d6153", <path d="M23 24a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM23 24h16M33 24v6M39 24v5" />),
  },
  {
    id: "boots",
    label: "Walks",
    said: "Boots by the back door.",
    icon: tile("#6d6a4c", <path d="M17 11h9v14c2 4 11 3 11 9v3H15V24zM15 32h22" />),
  },
  {
    id: "map",
    label: "Map",
    said: "The map of the north end.",
    icon: tile("#4f6773", <path d="M11 14l9-3 8 3 9-3v23l-9 3-8-3-9 3zM20 11v23M28 14v23" />),
  },
  {
    id: "book",
    label: "Guest book",
    said: "Sign it before you go.",
    icon: tile("#7b4f48", <path d="M24 15c-4-3-9-3-13-1v21c4-2 9-2 13 1 4-3 9-3 13-1V14c-4-2-9-2-13 1zv21" />),
  },
  {
    id: "camera",
    label: "Photos",
    said: "Last week's photos.",
    icon: tile("#55524c", <path d="M11 17h7l3-4h7l3 4h6v19H11zM30 26a6 6 0 1 1-12 0 6 6 0 0 1 12 0z" />),
  },
  {
    id: "post",
    label: "Post",
    said: "Three letters waiting for guests.",
    icon: tile("#9a7b4f", <path d="M10 15h28v19H10zM10 16l14 11 14-11" />),
  },
  {
    id: "moon",
    label: "Tonight",
    said: "Clear after ten. Good for stars.",
    icon: tile("#3d4557", <path d="M30 11a14 14 0 1 0 7 22 12 12 0 0 1-7-22z" />),
  },
];

export function HouseDemo() {
  const [chosen, setChosen] = useState("key");
  const [said, setSaid] = useState("Point along the row, then choose one.");
  const items: DockItem[] = things.map(({ id, label, said: words, icon }) => ({
    id,
    label,
    icon,
    current: id === chosen,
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
  const [chosen, setChosen] = useState("map");
  return (
    <div className="mt-6 flex justify-start rounded-3xl border border-rule px-4 py-14">
      <Dock
        side="left"
        label="Out of doors"
        items={things
          .filter(({ id }) => ["boots", "map", "camera", "moon"].includes(id))
          .map(({ id, label, icon }) => ({ id, label, icon, current: id === chosen, onSelect: () => setChosen(id) }))}
      />
    </div>
  );
}
