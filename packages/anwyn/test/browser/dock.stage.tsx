import { useState, type ReactNode } from "react";
import { Dock } from "../../dist/dock.js";

const names = ["Kettle", "Key", "Boots", "Map", "Book"];

export function Stage(): ReactNode {
  const [said, setSaid] = useState("");
  return (
    <div style={{ display: "grid", justifyItems: "center", paddingTop: 80 }}>
      <Dock
        label="The house"
        items={names.map((label) => ({
          id: label,
          label,
          icon: <svg viewBox="0 0 10 10" />,
          onSelect: () => setSaid(label),
        }))}
      />
      <output>{said}</output>
    </div>
  );
}
