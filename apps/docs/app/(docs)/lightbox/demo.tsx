"use client";

import { Lightbox } from "anwyn/lightbox";
import "anwyn/lightbox.css";

const photo = (file: string, alt: string, caption: string) => ({
  src: `/samples/${file}`,
  alt,
  caption,
  width: 900,
  height: 1100,
});
const wide = (file: string, alt: string, caption: string) => ({
  ...photo(file, alt, caption),
  width: 1500,
  height: 1000,
});

const photos = [
  wide("p1018-wide.jpg", "A road winding under green cliffs in low cloud", "The road up, an hour after you leave us."),
  photo(
    "p10.jpg",
    "Dark pines with blue sea and far hills behind",
    "Ingrid, on the way over. The ferry is out of shot.",
  ),
  photo("p15.jpg", "A thin waterfall above a bed of broken slate", "Tom and Ana found the falls. Take boots."),
  photo("p1050.jpg", "White sea stacks in dark green water", "Room two's winter in California."),
  photo("p28.jpg", "A stream running over rock into bright woods", "May, when everything turns at once."),
  photo(
    "p1039.jpg",
    "A waterfall dropping into a mossy gorge",
    "Sent by the Okafors, who came for two nights and stayed six.",
  ),
  wide("p1043-wide.jpg", "Granite cliffs and tall pines over a still river", "Ben's postcard from Yosemite."),
  wide(
    "p1015-wide.jpg",
    "A flat cliff top high above a long blue fjord",
    "Kari, back home, looking for somewhere steeper.",
  ),
  wide("p29-wide.jpg", "Snow peaks above a grey Himalayan valley", "Our cook's month off."),
];

// The tall ones sit best in a fan.
const prints = photos.filter(({ width, height }) => width < height).slice(0, 4);

export function GalleryDemo() {
  return <Lightbox className="mt-12" photos={photos} />;
}

export function OwnLayoutDemo() {
  return (
    <Lightbox photos={prints} className="mt-6 flex justify-center">
      {(one, index, open) => (
        <button
          type="button"
          onClick={open}
          className={`w-28 rounded-xl bg-background p-1.5 shadow-lg transition-transform hover:-translate-y-2 sm:w-36 ${
            index === 0 ? "" : "-ms-5"
          } ${index % 2 ? "rotate-3" : "-rotate-3"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the lightbox grows out of this very picture */}
          <img src={one.src} alt={one.alt} width={one.width} height={one.height} className="rounded-lg" />
        </button>
      )}
    </Lightbox>
  );
}
