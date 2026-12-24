import { useState, type ReactNode } from "react";
import { Tree } from "../../dist/tree.js";

export function Stage(): ReactNode {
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
  ]);
  return (
    <div style={{ minHeight: 300 }}>
      <Tree label="Files" items={items} onMove={setItems} />
    </div>
  );
}
