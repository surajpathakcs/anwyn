import { useState, type ReactNode } from "react";
import { Stat, StatGroup } from "../../dist/stat.js";

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

/** A week's figures for a guest house, and a button for the next one. */
export function Stage(): ReactNode {
  const [next, setNext] = useState(false);
  return (
    <div style={{ padding: 16 }}>
      <StatGroup>
        <Stat
          label="Taken this month"
          value={next ? 12480 : 8960}
          was={next ? 8960 : 7640}
          format={euro}
          better="up"
          line={[5200, 6100, 5900, 7640, next ? 12480 : 8960]}
          note="From 41 stays"
        />
        <Stat
          label="Rooms let"
          value={next ? 0.64 : 0.82}
          was={0.78}
          format={{ style: "percent" }}
          better="up"
          line={[0.6, 0.71, 0.68, 0.78, next ? 0.64 : 0.82]}
          note="Of nine rooms"
        />
        <Stat label="Cancellations" value={next ? 2 : 5} was={3} better="down" line={[4, 2, 3, 3, next ? 2 : 5]} />
        <Stat label="Breakfasts" value={212} was={212} />
      </StatGroup>
      <button type="button" style={{ marginTop: 16, minHeight: 44 }} onClick={() => setNext(!next)}>
        Next month
      </button>
    </div>
  );
}
