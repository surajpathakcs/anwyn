import type { CSSProperties, ReactElement } from "react";
import type { LoaderProps } from "./types";

const turn = (i: number): CSSProperties => ({ "--i": i }) as CSSProperties;

/** The moving part, drawn and left to the stylesheet. */
export function Mark({ kind }: { kind: NonNullable<LoaderProps["kind"]> }): ReactElement {
  if (kind === "dots" || kind === "line") {
    return (
      <span className="anwyn-loader-mark" aria-hidden="true">
        {(kind === "dots" ? [0, 1, 2] : [0]).map((i) => (
          <span key={i} style={turn(i)} />
        ))}
      </span>
    );
  }
  return (
    <svg className="anwyn-loader-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {kind === "ring" ? (
        <>
          <circle cx="16" cy="16" r="13" />
          <circle className="anwyn-loader-arc" cx="16" cy="16" r="13" pathLength="100" />
        </>
      ) : (
        // A wreath of seven leaves, coming into leaf one after another.
        [0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g key={i} transform={`rotate(${(i * 360) / 7} 16 16)`}>
            <path style={turn(i)} d="M11.5 5.4C13.6 1.4 18.4.6 21.8 3.6C19.3 7.6 14.6 8.4 11.5 5.4z" />
          </g>
        ))
      )}
    </svg>
  );
}
