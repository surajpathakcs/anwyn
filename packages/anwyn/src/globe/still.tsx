import type { ReactElement } from "react";
import { DESERTS, ICE, LAKES, LAND } from "./world";
import { nightPath, ringPath, toVecs, unpack } from "./shape";
import type { Axes, Vec } from "./sphere";

let grounds: Vec[][][] | undefined;
/** What the still picture is made of, from the bottom up. Read once, when first wanted. */
const read = (): Vec[][][] =>
  (grounds ??= [unpack(LAND, 10), unpack(DESERTS, 2), unpack(ICE, 4), unpack(LAKES, 10)].map(toVecs));
const PARTS = ["land", "sand", "ice", "sea"];

/** Moves the still picture to another view, for a browser that has no other. */
export function moveStill(svg: SVGSVGElement, view: Axes, sun: Vec | null): void {
  const paths = svg.querySelectorAll("path");
  read().forEach((rings, i) => paths[i].setAttribute("d", ringPath(rings, view, 0.008)));
  paths[PARTS.length].setAttribute("d", sun ? nightPath(sun, view) : "");
}

/** The world as a still picture: what the server sends, and what's there without WebGL. */
export function Still({ view, sun, id }: { view: Axes; sun: Vec | null; id: string }): ReactElement {
  return (
    <svg className="anwyn-globe-still" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}l`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" className="anwyn-globe-light" stopOpacity="0.2" />
          <stop offset="0.5" className="anwyn-globe-light" stopOpacity="0" />
          <stop offset="1" className="anwyn-globe-shade" stopOpacity="0.5" />
        </radialGradient>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.05" />
        </filter>
        <clipPath id={`${id}c`}>
          <circle r="1" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <circle r="1" className="anwyn-globe-sea" />
        {read().map((rings, i) => (
          <path
            key={i}
            suppressHydrationWarning
            className={`anwyn-globe-${PARTS[i]}`}
            d={ringPath(rings, view, 0.017)}
          />
        ))}
        <path
          suppressHydrationWarning
          className="anwyn-globe-night"
          filter={`url(#${id}b)`}
          d={sun ? nightPath(sun, view) : ""}
        />
        <circle r="1" fill={`url(#${id}l)`} />
      </g>
    </svg>
  );
}
