import { useState, type ReactNode } from "react";
import { GlassCarousel, type GlassCarouselProps } from "../../dist/glass-carousel.js";

/** Six flat pictures, each its own colour, all links. */
const own = ["#7a4b3a", "#4b6a55", "#3f5a78", "#8a7a4a", "#5d4a70", "#3a6f70"].map((colour, i) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="${colour}"/></svg>`,
  )}`,
  alt: `Picture ${i + 1}`,
  title: `Room ${i + 1}`,
  href: `#room-${i + 1}`,
}));

export function Stage({ width = 900, ...props }: Partial<GlassCarouselProps> & { width?: number }): ReactNode {
  const [at, setAt] = useState(0);
  return (
    <div style={{ width }}>
      <GlassCarousel
        label="Rooms"
        items={own}
        onIndexChange={setAt}
        style={{ "--anwyn-glass-height": "300px" } as React.CSSProperties}
        {...props}
      />
      <output>{at}</output>
    </div>
  );
}
