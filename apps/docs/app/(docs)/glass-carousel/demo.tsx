"use client";

import { GlassCarousel, type GlassCarouselItem } from "anwyn/glass-carousel";
import "anwyn/glass-carousel.css";

const walks: readonly GlassCarouselItem[] = [
  {
    src: "/samples/p1018-wide.jpg",
    alt: "A narrow road curving below green cliffs under a pale, cloudy sky.",
    title: "The Quiraing",
    ratio: 1.45,
  },
  {
    src: "/samples/p15.jpg",
    alt: "A thin waterfall dropping between dark, mossy cliffs onto grey rocks.",
    title: "The burn",
  },
  {
    src: "/samples/p1050.jpg",
    alt: "Two pale sea stacks standing in dark green water beside a line of cliffs.",
    title: "The stacks",
  },
  {
    src: "/samples/p29-wide.jpg",
    alt: "Snow-covered peaks above a dark valley, with cloud along the ridge.",
    title: "The high pass",
    ratio: 1.45,
  },
  {
    src: "/samples/p10.jpg",
    alt: "Dark treetops in front of a strip of blue water, with low hills on the far side.",
    title: "Above the sound",
  },
  {
    src: "/samples/p1043.jpg",
    alt: "Tall pines beside a still river, with a grey rock face behind them.",
    title: "The river bend",
  },
  {
    src: "/samples/p28.jpg",
    alt: "A wooded gorge in full leaf, with a fallen trunk across the rocks.",
    title: "The gorge",
  },
];

export function WalksDemo() {
  return (
    <GlassCarousel
      className="mt-12 [--anwyn-glass-height:clamp(17rem,38vw,23rem)]"
      label="Walks"
      items={walks}
      defaultIndex={2}
    />
  );
}
