import type { ReactNode } from "react";
import { Peek } from "../../dist/peek.js";

/** A plain picture of one colour, so that nothing has to be fetched. */
const picture = (fill: string, height: number) => ({
  src: `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${height}"><rect width="400" height="${height}" fill="${fill}"/></svg>`,
  width: 400,
  height,
});

export function Stage(): ReactNode {
  return (
    <div style={{ paddingTop: 80 }}>
      <Peek
        label="Work"
        size="10em"
        items={[
          { id: "a", title: "Harbour", href: "#a", meta: "2025", image: picture("teal", 500) },
          { id: "b", title: "Letters", href: "#b", meta: "2024" },
          { id: "c", title: "Hill", href: "#c", meta: "2023", image: picture("olive", 300) },
        ]}
      />
    </div>
  );
}
