import type { ReactElement } from "react";
import { Panels } from "../../dist/panels.js";

const photo = (hue: number): string =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="hsl(${hue} 30% 45%)"/><circle cx="600" cy="400" r="220" fill="hsl(${hue} 40% 70%)"/></svg>`,
  );

const items = ["One", "Two", "Three", "Four", "Five"].map((title, i) => ({
  id: title.toLowerCase(),
  title,
  detail: <a href={`#${title.toLowerCase()}`}>More on {title}</a>,
  src: photo(i * 60),
  alt: `Photo ${title}`,
}));

/** Five photos, each with a link in its words. */
export function Stage({ openOn }: { openOn?: "point" | "press" }): ReactElement {
  return <Panels label="Rooms" items={items} openOn={openOn} />;
}
