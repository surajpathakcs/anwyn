"use client";

import Image from "next/image";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

const places = [
  {
    id: "coast",
    label: "Coast",
    photo: "p1050.jpg",
    title: "Davenport",
    text: "Sea stacks, cold water and no hurry at all.",
  },
  {
    id: "valley",
    label: "Valley",
    photo: "p1043.jpg",
    title: "Yosemite",
    text: "Granite walls, tall pines and a river that barely moves.",
  },
  {
    id: "forest",
    label: "Forest",
    photo: "p1039.jpg",
    title: "Salt Creek",
    text: "A waterfall you hear long before you see it.",
  },
  {
    id: "summit",
    label: "Summit",
    photo: "p29.jpg",
    title: "Khumbu",
    text: "Thin air, loose stone and the highest ground there is.",
  },
] as const;

export function TabsDemo() {
  return (
    <Tabs
      className="mt-12 [&_[role=tablist]]:mx-auto"
      label="Landscape"
      defaultValue="valley"
      tabs={places.map(({ id, label, photo, title, text }) => ({
        id,
        label,
        content: (
          <figure className="relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-[#22332a] p-7 text-white sm:aspect-[16/9] sm:p-9">
            <Image
              src={`/samples/${photo}`}
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 832px) 784px, 100vw"
              className="-z-20 object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/65 to-transparent to-60%" />
            <figcaption>
              <p className="text-4xl font-medium tracking-[-0.04em] sm:text-6xl">{title}</p>
              <p className="mt-2 text-white/90">{text}</p>
            </figcaption>
          </figure>
        ),
      }))}
    />
  );
}

const sections = [
  { id: "about", label: "About", content: "Four rooms, one long table and a stove that is never out." },
  {
    id: "food",
    label: "Food",
    content:
      "Breakfast is bread, eggs and whatever is ripe. Supper is one dish, eaten together at seven. Tell us beforehand if there is something you don't eat, and we'll cook around it.",
  },
  { id: "getting-here", label: "Getting here", content: "The last bus leaves the station at ten past four." },
];

export function LineDemo() {
  return (
    <Tabs
      mark="line"
      label="The lodge"
      className="mt-6"
      tabs={sections.map((section) => ({
        ...section,
        content: <p className="max-w-lg text-lg leading-8">{section.content}</p>,
      }))}
    />
  );
}
