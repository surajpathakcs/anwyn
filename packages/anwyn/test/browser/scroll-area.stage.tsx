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
  /** Shows one inside another instead, and one with a small button at its edge. */
  nested?: boolean;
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
  nested,
  dir,
  style = { height: 200 },
}: StageProps): ReactElement {
  const [count, setCount] = useState(lines);
  const [size, setSize] = useState(style);
  const first = Math.max(0, count - keep);
  if (nested) return <Nest />;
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

function Nest(): ReactElement {
  const [presses, setPresses] = useState(0);
  return (
    <StrictMode>
      <div id="nest" style={{ padding: 40, width: 300 }}>
        <ScrollArea label="Outer" style={{ height: 200 }}>
          <ScrollArea label="Inner" style={{ height: 100 }}>
            <div style={{ height: 400 }} />
          </ScrollArea>
          <div style={{ height: 600 }} />
        </ScrollArea>
      </div>
      <div id="edge" style={{ padding: 40, width: 300 }}>
        <ScrollArea label="Edge" style={{ height: 200 }}>
          <div style={{ height: 900, paddingTop: 150, textAlign: "right" }}>
            <button type="button" style={{ width: 20, height: 20, padding: 0 }} onClick={() => setPresses(presses + 1)}>
              {presses}
            </button>
          </div>
        </ScrollArea>
      </div>
    </StrictMode>
  );
}
