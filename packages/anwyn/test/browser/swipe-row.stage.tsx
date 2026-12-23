import { useState, type ReactNode } from "react";
import { SwipeRow } from "../../dist/swipe-row.js";

/** Three letters, and a line that says what was last done. */
export function Stage(): ReactNode {
  const [rows, setRows] = useState(["Ailsa", "Morag", "Ruaridh"]);
  const [done, setDone] = useState("");
  return (
    <>
      {rows.map((name) => (
        <SwipeRow
          key={name}
          data-testid={name}
          start={[{ id: "keep", label: "Keep", colour: "good", onSelect: () => setDone(`Kept ${name}`) }]}
          end={[
            { id: "later", label: "Later", onSelect: () => setDone(`Later ${name}`) },
            {
              id: "delete",
              label: "Delete",
              colour: "danger",
              onSelect: () => {
                setRows((all) => all.filter((one) => one !== name));
                setDone(`Deleted ${name}`);
              },
            },
          ]}
        >
          <div style={{ padding: "20px 16px" }}>{name}</div>
        </SwipeRow>
      ))}
      <output>{done}</output>
    </>
  );
}
