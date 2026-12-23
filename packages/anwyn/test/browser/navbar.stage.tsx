import type { ReactNode } from "react";
import { Navbar } from "../../dist/navbar.js";

const panel = (name: string, width: number): ReactNode => (
  <div style={{ width, height: width / 2 }}>
    <a href={`#${name}`}>{name}</a>
  </div>
);

/** A guest house's header over a page long enough to scroll. */
export function Stage({ more = 0 }: { more?: number }): ReactNode {
  return (
    <div style={{ height: 2000 }}>
      <Navbar
        brand={<a href="#home">Ashgrove</a>}
        labels={{ open: "Open menu", close: "Close menu" }}
        items={[
          { id: "rooms", label: "Rooms", panel: panel("loft", 360) },
          { id: "island", label: "Island", panel: panel("quiraing", 240) },
          { id: "journal", label: "Journal", href: "#journal", current: true },
          ...Array.from({ length: more }, (_, i) => ({ id: `more-${i}`, label: `Getting here ${i}`, href: "#more" })),
        ]}
        end={<button type="button">Book</button>}
      />
    </div>
  );
}
