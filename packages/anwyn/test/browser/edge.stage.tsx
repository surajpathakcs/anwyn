import { useState, type CSSProperties, type ReactNode } from "react";
import { Edge, type EdgeProps } from "../../dist/edge.js";

/** A card with a light on its edge, and a button that starts and ends its work. */
export function Stage({
  w = 320,
  h = 180,
  round = "18px",
  dark = false,
  pad = 30,
  ...rest
}: Partial<EdgeProps> & { w?: number | string; h?: number; round?: string; dark?: boolean; pad?: number }): ReactNode {
  const [busy, setBusy] = useState(false);
  const card: CSSProperties = {
    width: w,
    height: h,
    boxSizing: "border-box",
    padding: 12,
    borderRadius: round,
    background: dark ? "#1a1a18" : "#fff",
    border: `1px solid ${dark ? "#30302d" : "#e2dfd8"}`,
  };
  return (
    <div style={{ padding: pad }}>
      <Edge {...rest}>
        <div id="card" aria-busy={busy} style={card}>
          <button onClick={() => setBusy(!busy)}>Work</button>
        </div>
      </Edge>
    </div>
  );
}
