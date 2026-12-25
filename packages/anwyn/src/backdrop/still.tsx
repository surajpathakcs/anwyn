import type { ReactElement } from "react";
import { branches, leafPath } from "./branches";
import { heightAt, ridges } from "./ridges";
import type { BackdropKind } from "./types";

/** As wide as the still picture is worked out for. Wider pages have only the light there, until it's drawn. */
const WIDE = 1600;
const STEP = 16;

/** The shapes in a kind's still picture, in the same places as in the drawing. The rest of it is CSS. */
export function Still({ kind, seed, id }: { kind: BackdropKind; seed: number; id: string }): ReactElement | null {
  if (kind === "leaves")
    return (
      <svg className="anwyn-backdrop-shapes" aria-hidden="true" focusable="false">
        {branches(seed, WIDE).map((branch, i) => (
          <g key={i}>
            <filter id={`${id}${String(i)}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={branch.soft * 0.62} />
            </filter>
            <path suppressHydrationWarning d={leafPath(branch)} filter={`url(#${id}${String(i)})`} />
          </g>
        ))}
      </svg>
    );
  if (kind === "mist")
    return (
      <svg className="anwyn-backdrop-shapes" aria-hidden="true" focusable="false">
        {ridges(seed).map((ridge, i, { length }) => {
          let d = "M0 2000";
          for (let x = 0; x <= WIDE * 1.5; x += STEP) d += `L${String(x)} ${(-heightAt(ridge, x)).toFixed(1)}`;
          return (
            <svg key={i} y={`${(ridge.line * 100).toFixed(2)}%`} overflow="visible">
              <linearGradient id={`${id}${String(i)}`} gradientUnits="userSpaceOnUse" x2="0" y1="-60" y2={150 + 30 * i}>
                <stop stopOpacity={0.1 + 0.8 * ((i + 1) / length) ** 1.7} className="anwyn-backdrop-hill" />
                <stop offset="1" stopOpacity={i === length - 1 ? 0.35 : 0} className="anwyn-backdrop-hill" />
              </linearGradient>
              <path suppressHydrationWarning d={`${d}V2000Z`} fill={`url(#${id}${String(i)})`} />
            </svg>
          );
        })}
      </svg>
    );
  return null;
}
