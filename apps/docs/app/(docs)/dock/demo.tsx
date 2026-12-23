"use client";

import Image from "next/image";
import { useState } from "react";
import { Dock, type DockItem } from "anwyn/dock";
import "anwyn/dock.css";
import { book, camera, hills, house, key, letter, moon, pin } from "./icons";

const things = [
  { id: "kettle", label: "Kitchen", said: "The kettle is on.", icon: house },
  { id: "key", label: "Rooms", said: "Four rooms, one still free.", icon: key },
  { id: "hills", label: "Walks", said: "Boots by the back door.", icon: hills },
  { id: "map", label: "Map", said: "The map of the north end.", icon: pin },
  { id: "book", label: "Guest book", said: "Sign it before you go.", icon: book },
  { id: "camera", label: "Photos", said: "Last week's photos.", icon: camera },
  { id: "post", label: "Post", said: "Three letters waiting for guests.", icon: letter },
  { id: "moon", label: "Tonight", said: "Clear after ten. Good for stars.", icon: moon },
];

const tools = [
  { id: "home", label: "Home", tint: "#34c759", icon: house },
  { id: "work", label: "Work", tint: "#0a84ff", icon: camera },
  { id: "words", label: "Writing", tint: "#ff9f0a", icon: book },
  { id: "mail", label: "Write to me", tint: "#ff375f", icon: letter, apart: true },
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
        src="/samples/p1015-wide.jpg"
        alt=""
        fill
        loading="eager"
        sizes="(min-width: 832px) 784px, 100vw"
        className="-z-20 origin-[100%_60%] scale-140 object-cover"
      />
      <div className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-linear-to-b from-black/50 to-transparent" />
      <figcaption
        aria-live="polite"
        className="absolute inset-x-6 top-7 text-center text-xl font-medium text-balance text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.5)] sm:text-2xl"
      >
        {said}
      </figcaption>
      <Dock theme="dark" label="The house" items={items} />
    </figure>
  );
}

export function SideDemo() {
  const [chosen, setChosen] = useState("home");
  return (
    <div className="relative isolate mt-6 flex justify-start overflow-hidden rounded-3xl px-5 py-20 sm:px-7">
      <Image
        src="/samples/p1018.jpg"
        alt=""
        fill
        sizes="(min-width: 832px) 784px, 100vw"
        className="-z-10 object-cover"
      />
      <Dock
        side="left"
        theme="dark"
        label="Pages"
        items={tools.map((tool) => ({ ...tool, current: tool.id === chosen, onSelect: () => setChosen(tool.id) }))}
      />
    </div>
  );
}
