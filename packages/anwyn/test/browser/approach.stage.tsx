import type { ReactElement } from "react";
import { Approach } from "../../dist/approach.js";

const photo =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="hsl(130 20% 40%)"/><circle cx="600" cy="400" r="220" fill="hsl(40 40% 70%)"/></svg>`,
  );

/** A photo, a title and two lines of words, one a link. */
export function Stage(): ReactElement {
  return (
    <Approach media={<img src={photo} alt="A glen" />} title="The glen comes to you">
      <p>Stay a night.</p>
      <a href="#rooms">See the rooms</a>
    </Approach>
  );
}
