import { useState, type ReactNode } from "react";
import { Carousel } from "../../dist/carousel.js";

/** Six rooms, each one a link, and where the rail says it is. */
export function Stage(): ReactNode {
  const [at, setAt] = useState(0);
  return (
    <div style={{ width: 600 }}>
      <Carousel label="Rooms" size="400px" onIndexChange={setAt}>
        {Array.from({ length: 6 }, (_, i) => (
          <a key={i} href={`#room-${i + 1}`} style={{ display: "block", height: 200, background: "#8884" }}>
            Room {i + 1}
          </a>
        ))}
      </Carousel>
      <output>{at}</output>
    </div>
  );
}
