import type { ReactNode } from "react";
import { Lightbox } from "../../dist/lightbox.js";

const photos = ["#6b7a5e", "#8a7563", "#5d6f7c", "#77705f"].map((colour, i) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100"><rect width="900" height="1100" fill="${colour}"/></svg>`,
  )}`,
  alt: `Room ${String(i + 1)}`,
  width: 900,
  height: 1100,
}));

export function Stage(): ReactNode {
  return (
    <div style={{ width: 600 }}>
      <Lightbox photos={photos} columns={2} />
    </div>
  );
}
