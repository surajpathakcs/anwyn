import type { ReactNode } from "react";
import { Gallery } from "../../dist/gallery.js";

const shapes: [number, number][] = [
  [1500, 1000],
  [900, 1100],
  [900, 1100],
  [1500, 1000],
  [1000, 1000],
  [1600, 900],
  [900, 1200],
  [1500, 1000],
];
const colours = ["#6b7a5e", "#8a7563", "#5d6f7c", "#77705f"];
const photos = shapes.map(([width, height], i) => ({
  id: `p${String(i)}`,
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"><rect width="100%" height="100%" fill="${colours[i % 4]}"/></svg>`,
  )}`,
  alt: `Photo ${String(i + 1)}`,
  width,
  height,
  caption: `Caption ${String(i + 1)}`,
  tags: [i % 2 ? "Hills" : "Water"],
}));

export function Stage({ layout }: { layout?: "rows" | "columns" }): ReactNode {
  return <Gallery photos={photos} layout={layout} size={140} onSelect={() => undefined} />;
}
