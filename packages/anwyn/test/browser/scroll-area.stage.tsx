import { StrictMode, useState, type CSSProperties, type ReactElement } from "react";
import { ScrollArea } from "../../dist/scroll-area.js";

interface StageProps {
  axis?: "x" | "y" | "both";
  bars?: "auto" | "always" | "hidden";
  stickToEnd?: boolean;
  /** How many lines there are to begin with. */
  lines?: number;
  /** How many are kept: the first go as more arrive. */
  keep?: number;
  dir?: "ltr" | "rtl";
  style?: CSSProperties;
}

/** Two areas side by side, with buttons that change what is in the first and how large it is. */
export function Stage({
  axis,
  bars,
  stickToEnd,
  lines = 40,
  keep = 1000,
  dir,
  style = { height: 200 },
}: StageProps): ReactElement {
  const [count, setCount] = useState(lines);
  const [size, setSize] = useState(style);
  const first = Math.max(0, count - keep);
  return (
    <StrictMode>
      <div dir={dir} style={{ padding: 40 }}>
        <button type="button" onClick={() => setCount(count + 5)}>
          More
        </button>
        <button type="button" onClick={() => setCount(2)}>
          Few
        </button>
        <button type="button" onClick={() => setSize({ height: 300 })}>
          Taller
        </button>
        <ScrollArea label="Log" axis={axis} bars={bars} stickToEnd={stickToEnd} style={size}>
          {Array.from({ length: count - first }, (_, i) => (
            <p key={first + i} style={{ margin: 0, lineHeight: "20px", width: axis && axis !== "y" ? 900 : undefined }}>
              Line {first + i + 1}
            </p>
          ))}
        </ScrollArea>
        <ScrollArea label="Other" style={{ maxHeight: 100 }}>
          <p style={{ margin: 0 }}>Nothing to scroll.</p>
        </ScrollArea>
      </div>
    </StrictMode>
  );
}
