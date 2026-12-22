/** The pages of the sample site in the Page transition demo. */
export const places = [
  { slug: "skye", name: "Skye", country: "Scotland", photo: "/samples/p1018.jpg", line: "Wind, wet grass, one road." },
  {
    slug: "lysefjord",
    name: "Lysefjord",
    country: "Norway",
    photo: "/samples/p1015.jpg",
    line: "Six hundred metres, straight down.",
  },
  {
    slug: "khumbu",
    name: "Khumbu",
    country: "Nepal",
    photo: "/samples/p29.jpg",
    line: "Walk slowly. The air is thin.",
  },
  {
    slug: "yosemite",
    name: "Yosemite",
    country: "California",
    photo: "/samples/p1043.jpg",
    line: "Granite, pine and still water.",
  },
] as const;

export type Place = (typeof places)[number];
