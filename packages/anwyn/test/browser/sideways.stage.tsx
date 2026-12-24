import type { ReactNode } from "react";
import { Sideways } from "../../dist/sideways.js";

const stops = ["One", "Two", "Three", "Four", "Five", "Six"];

/** Six stops with a button each, and page above and below. */
export function Stage(): ReactNode {
  return (
    <div style={{ paddingBlock: "300px 1200px" }}>
      <a href="#three">To three</a>
      <Sideways label="A year" gap="16px" pad="24px" heading={<h2>Heading</h2>}>
        {stops.map((name) => (
          <div key={name} id={name.toLowerCase()} style={{ width: 300, height: 260, overflow: "hidden" }}>
            <button type="button">{name}</button>
          </div>
        ))}
      </Sideways>
    </div>
  );
}
