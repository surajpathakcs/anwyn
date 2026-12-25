import type { ReactNode } from "react";
import { Loader, type LoaderProps } from "../../dist/loader.js";

/** All four, side by side. */
export function Stage(props: Partial<LoaderProps>): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 56, justifyContent: "center", padding: 40 }}>
      {(["ring", "dots", "leaf", "line"] as const).map((kind) => (
        <Loader key={kind} kind={kind} size={40} {...props} />
      ))}
      <Loader kind="leaf" size={64} late={[{ after: 500, text: "Still airing the room…" }]} {...props} />
    </div>
  );
}
