// The demo's website: its files, and what's in them.
import type { TreeItem } from "anwyn/tree";

export const site: TreeItem[] = [
  {
    id: "rooms",
    name: "rooms",
    items: [
      { id: "sea", name: "sea-room.md" },
      { id: "loft", name: "loft.md", note: "new" },
      { id: "garden", name: "the-room-that-looks-over-the-walled-garden.md" },
    ],
  },
  {
    id: "photos",
    name: "photos",
    items: [
      { id: "shore", name: "shore.jpg", note: "184 KB" },
      { id: "gorge", name: "gorge.jpg", note: "96 KB" },
    ],
  },
  { id: "drafts", name: "drafts", items: [] },
  { id: "home", name: "index.html" },
  { id: "find", name: "finding-us.html" },
  { id: "style", name: "style.css" },
  { id: "rates", name: "rates.json" },
];

export const photos: Readonly<Record<string, string>> = {
  shore: "/samples/p1015.jpg",
  gorge: "/samples/p15.jpg",
};

export const texts: Readonly<Record<string, string>> = {
  sea: "# The sea room\n\nGround floor, a few steps from\nthe water. Sleeps two.\n\nThe window seat fits one person\nand one dog.",
  loft: "# The loft\n\nUnder the eaves, with a long\nwindow over the bay.\n\nMind your head on the left.",
  garden: "# The garden room\n\nOpens onto the walled garden.\nHelp yourself to the mint.",
  home: "<h1>Ashgrove</h1>\n<p>\n  Four rooms at the end\n  of the road.\n</p>",
  find: "<h1>Finding us</h1>\n<p>\n  Turn left at the red\n  letter box, then keep going.\n</p>",
  style: "body {\n  color: #262421;\n  background: #fbfaf8;\n}",
  rates: '{\n  "loft": 175,\n  "sea": 145,\n  "garden": 160\n}',
};
