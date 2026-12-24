import { useState, type ReactNode } from "react";
import { Tour } from "../../dist/tour.js";

const steps = [
  { target: "#tour-search", title: "Find a guest", children: "Type a name." },
  { target: "#tour-add", title: "Book someone in", children: "Press it.", press: true },
  { target: "#tour-far", title: "Out of sight", children: "Down the page." },
  { title: "That's all" },
];

export function Stage(): ReactNode {
  const [open, setOpen] = useState(false);
  const [ended, setEnded] = useState("");
  return (
    <div style={{ padding: 40 }}>
      <button type="button" id="tour-start" onClick={() => setOpen(true)}>
        Show me round
      </button>
      <input id="tour-search" aria-label="Search" style={{ display: "block", margin: "40px 0", borderRadius: 10 }} />
      <button type="button" id="tour-add">
        Add
      </button>
      <output data-ended="">{ended}</output>
      <div id="tour-far" style={{ marginTop: 1200, marginBottom: 600, height: 60 }}>
        Far
      </div>
      <Tour
        steps={steps}
        open={open}
        onOpenChange={(next, how) => {
          setOpen(next);
          setEnded(how);
        }}
      />
    </div>
  );
}
