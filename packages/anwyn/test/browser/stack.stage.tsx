import type { ReactNode } from "react";
import { Stack } from "../../dist/stack.js";

const cards = ["Loft", "Byre", "Garden", "Gable"];

/** Four cards with a button each, and page above and below. */
export function Stage(): ReactNode {
  return (
    <div style={{ paddingBlock: "300px 1200px" }}>
      <Stack top="40px" step="12px">
        {cards.map((name) => (
          <div key={name} style={{ height: 360, padding: 24 }}>
            <button type="button">{name}</button>
          </div>
        ))}
      </Stack>
    </div>
  );
}
