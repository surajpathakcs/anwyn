import type { GalleryLabels } from "./types";

export const words: GalleryLabels = {
  all: "All",
  filter: "Show",
  photos: (n) => `${String(n)} ${n === 1 ? "photo" : "photos"}`,
  open: (alt) => `Open ${alt}`,
};
