"use client";

import { useState } from "react";
import { Gallery, type GalleryPhoto } from "anwyn/gallery";
import { Lightbox } from "anwyn/lightbox";
import { Tabs } from "anwyn/tabs";
import "anwyn/gallery.css";
import "anwyn/lightbox.css";
import "anwyn/tabs.css";

const photo = (file: string, alt: string, caption: string, tags: string[]): GalleryPhoto => ({
  id: file,
  src: `/samples/${file}`,
  alt,
  caption,
  tags,
  width: 900,
  height: 1100,
});
const wide = (file: string, alt: string, caption: string, tags: string[]): GalleryPhoto => ({
  ...photo(file, alt, caption, tags),
  width: 1500,
  height: 1000,
});

const photos = [
  wide("p1018-wide.jpg", "A road winding under green cliffs in low cloud", "The road up to us.", ["Hills"]),
  photo("p10.jpg", "Dark pines with blue sea and far hills behind", "Ingrid, on the way over.", ["Water", "Woods"]),
  photo("p15.jpg", "A thin waterfall above a bed of broken slate", "The falls. Take boots.", ["Water", "Hills"]),
  photo("p1050.jpg", "White sea stacks in dark green water", "Room two's winter away.", ["Water"]),
  photo("p28.jpg", "A stream running over rock into bright woods", "May, all at once.", ["Water", "Woods"]),
  photo("p1039.jpg", "A tall waterfall between mossy trees", "An hour's walk, mostly up.", ["Water", "Woods"]),
  wide("p1043-wide.jpg", "Granite cliffs and tall pines over a still river", "Ben's postcard.", ["Hills", "Woods"]),
  wide("p1015-wide.jpg", "A river bending through a deep green valley", "From the top, on a clear day.", [
    "Water",
    "Hills",
  ]),
  wide("p29-wide.jpg", "Snow peaks above a grey Himalayan valley", "Our cook's month off.", ["Hills"]),
];
const large = photos.map(({ src, alt, width, height, caption }) => ({ src, alt, width, height, caption }));

export function GalleryDemo() {
  const [layout, setLayout] = useState<"rows" | "columns">("rows");
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="mt-12">
      <Tabs
        className="mb-4"
        label="Layout"
        value={layout}
        onValueChange={(id) => setLayout(id === "columns" ? "columns" : "rows")}
        tabs={[
          { id: "rows", label: "Rows" },
          { id: "columns", label: "Columns" },
        ]}
      />
      <Gallery photos={photos} layout={layout} size={220} gap={10} onSelect={(_, index) => setOpen(index)} />
      {/* Only the viewer: the gallery above is the way in. */}
      <Lightbox photos={large} open={open} onOpenChange={setOpen}>
        {() => null}
      </Lightbox>
    </div>
  );
}
