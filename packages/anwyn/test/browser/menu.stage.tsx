import { useState, type ReactNode } from "react";
import { ContextMenu, Menu, type MenuItem } from "../../dist/menu.js";

/** A button with a submenu, and an area with a menu. What was chosen is written below. */
export function Stage(): ReactNode {
  const [said, setSaid] = useState("");
  const items: MenuItem[] = [
    { id: "rename", label: "Rename", onSelect: () => setSaid("rename") },
    { id: "move", label: "Move to", items: [{ id: "walks", label: "Walks", onSelect: () => setSaid("walks") }] },
    { id: "delete", label: "Delete", danger: true, onSelect: () => setSaid("delete") },
  ];
  return (
    <div style={{ padding: "60px 120px" }}>
      <Menu label="Photo" items={items} trigger={<button type="button">More</button>} />
      <ContextMenu label="Area" items={items} style={{ width: 300, height: 200, marginTop: 200 }}>
        photo
      </ContextMenu>
      <output>{said}</output>
    </div>
  );
}
