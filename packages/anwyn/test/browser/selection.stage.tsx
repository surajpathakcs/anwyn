import { useState, type ReactElement } from "react";
import { Selection } from "../../dist/selection.js";

const all = Array.from({ length: 8 }, (_, i) => `Photo ${i + 1}`);

/** Eight plain tiles that can be deleted. */
export function Stage(): ReactElement {
  const [items, setItems] = useState(all);
  return (
    <Selection
      items={items}
      keyOf={(name) => name}
      nameOf={(name) => name}
      label="Photos"
      columns={4}
      actions={[
        { id: "share", label: "Share", onSelect: (keys) => (document.title = keys.join()) },
        {
          id: "delete",
          label: "Delete",
          danger: true,
          onSelect: (keys) => setItems(items.filter((name) => !keys.includes(name))),
        },
      ]}
    >
      {(name) => <div style={{ height: 90, background: "#8a9a86" }}>{name}</div>}
    </Selection>
  );
}
