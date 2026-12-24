import { useState, type ReactNode } from "react";
import { Tree } from "../../dist/tree.js";

/** `many` files in a box that scrolls. */
export function Stage({ many = 0 }: { many?: number }): ReactNode {
  const [items, setItems] = useState([
    {
      id: "rooms",
      name: "rooms",
      items: [
        { id: "loft", name: "loft.md" },
        { id: "sea", name: "sea.md" },
      ],
    },
    { id: "photos", name: "photos", items: [] },
    { id: "home", name: "home.html" },
    ...Array.from({ length: many }, (_, i) => ({ id: `n${i}`, name: `note-${i}.md` })),
  ]);
  return (
    <div data-box style={{ height: 300, overflow: "auto" }}>
      <Tree label="Files" items={items} onMove={setItems} />
    </div>
  );
}
