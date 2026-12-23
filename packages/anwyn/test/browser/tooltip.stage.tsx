import type { ReactNode } from "react";
import { Preview, Tooltip } from "../../dist/tooltip.js";

/** Two tools and a line with a link, well away from the edges. */
export function Stage(): ReactNode {
  return (
    <div style={{ padding: "220px 120px" }}>
      <Tooltip content="Bold" shortcut="Ctrl B">
        <button type="button">B</button>
      </Tooltip>
      <Tooltip content="Slanted, for names of boats">
        <button type="button">I</button>
      </Tooltip>
      <p>
        Walk to{" "}
        <Preview href="#castle" title="Dunvegan Castle" description="An hour north." site="skye.example">
          the castle
        </Preview>{" "}
        if it is dry.
      </p>
    </div>
  );
}
