import { useState, type ReactNode } from "react";
import { Badge } from "../../dist/badge.js";

const course = ["Held", "Confirmed by the owner", "Here"];

/** A word in a line that changes, and a row of chips. */
export function Stage(): ReactNode {
  const [at, setAt] = useState(0);
  const [chips, setChips] = useState(["Bath", "Sea view", "Kitchen"]);
  return (
    <div>
      <p style={{ font: "32px/1.1 sans-serif" }} data-line="plain">
        Heather
      </p>
      <p style={{ font: "32px/1.1 sans-serif" }} data-line="badged">
        Heather <Badge dot>{course[at]}</Badge> <i>from May</i>
      </p>
      <button type="button" onClick={() => setAt((at + 1) % course.length)}>
        Next
      </button>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {chips.map((chip) => (
          <Badge key={chip} onRemove={() => setChips((now) => now.filter((other) => other !== chip))}>
            {chip}
          </Badge>
        ))}
      </div>
    </div>
  );
}
