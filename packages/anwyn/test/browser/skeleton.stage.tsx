import { useState, type ReactNode } from "react";
import { Skeleton } from "../../dist/skeleton.js";

/** A small card that loads when told to. */
export function Stage({ start = true }: { start?: boolean }): ReactNode {
  const [loading, setLoading] = useState(start);
  return (
    <>
      <button type="button" onClick={() => setLoading(!loading)}>
        Turn
      </button>
      <Skeleton loading={loading} label="Loading guest">
        <div style={{ padding: 20, overflow: "hidden", borderRadius: 16, font: "16px/24px sans-serif" }}>
          <h3 style={{ margin: 0 }}>{loading ? "Example name" : "Isla Munro"}</h3>
          <p style={{ margin: 0, width: 200 }}>
            {loading
              ? "Two lines of example text, so it wraps once."
              : "Here for the light, and for four long days of it."}
          </p>
          <button type="button" style={{ borderRadius: 10, height: 40 }}>
            Write
          </button>
        </div>
      </Skeleton>
    </>
  );
}
