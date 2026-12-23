import { useState, type ReactNode } from "react";
import { Compare } from "../../dist/compare.js";

const picture = (fill: string, alt: string): { src: string; alt: string } => ({
  src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="${fill}"/></svg>`)}`,
  alt,
});

/** Two flat pictures, and what was last reported. */
export function Stage(): ReactNode {
  const [value, setValue] = useState(50);
  return (
    <div style={{ width: 400 }}>
      <Compare before={picture("#876", "Then")} after={picture("#678", "Now")} onValueChange={setValue} />
      <output>{value}</output>
    </div>
  );
}
