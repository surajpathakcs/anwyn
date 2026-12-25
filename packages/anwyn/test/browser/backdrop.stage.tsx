import type { CSSProperties, ReactElement } from "react";
import { Backdrop, type BackdropProps } from "../../dist/backdrop.js";

/** A heading over the weather, or many of them. */
export function Stage({
  many = 1,
  height = 420,
  heading,
  words,
  style,
  ...rest
}: BackdropProps & { many?: number; height?: number; heading?: CSSProperties; words?: CSSProperties }): ReactElement {
  return (
    <>
      {Array.from({ length: many }, (_, i) => (
        <Backdrop key={i} {...rest} style={{ minHeight: height, display: "grid", placeItems: "center", ...style }}>
          <div style={{ padding: 32, textAlign: "center", maxWidth: 420 }}>
            <h2 style={{ font: "500 38px/1.15 Georgia, serif", margin: "0 0 12px", ...heading }}>
              Stay a little longer
            </h2>
            <p style={{ margin: 0, ...words }}>Four rooms above the bay, and nothing you have to do.</p>
          </div>
        </Backdrop>
      ))}
    </>
  );
}
