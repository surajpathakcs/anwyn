"use client";

import { Peek, type PeekItem } from "anwyn/peek";
import "anwyn/peek.css";

const work: [photo: string, wide: boolean, title: string, note: string, year: string][] = [
  ["p1050", false, "Stacks in a green cove", "Davenport", "2026"],
  ["p1018", true, "Cloud on the ridge", "Above the house", "2026"],
  ["p15", false, "The long fall", "Up the burn", "2025"],
  ["p1043", true, "Valley floor", "Yosemite", "2025"],
  ["p10", false, "Sea over the firs", "The far shore", "2024"],
  ["p1015", true, "River, last light", "The glen", "2024"],
  ["p1039", false, "Into the cleft", "Salt Creek", "2023"],
  ["p29", true, "Thin air", "Khumbu", "2022"],
  ["p28", false, "Head of the falls", "Spring water", "2021"],
];

const items: PeekItem[] = work.map(([photo, wide, title, note, year]) => {
  const src = `/samples/${photo}${wide ? "-wide" : ""}.jpg`;
  return {
    id: photo,
    title,
    note,
    meta: year,
    href: src,
    image: { src, width: wide ? 1500 : 900, height: wide ? 1000 : 1100 },
  };
});

export function PeekDemo() {
  return <Peek className="mt-12" label="Photographs" items={items} />;
}
