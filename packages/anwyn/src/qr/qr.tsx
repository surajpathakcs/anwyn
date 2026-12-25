import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { readCssColours } from "../internal/colour";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { codeOf } from "./code";
import { checkColours } from "./contrast";
import type { QRProps } from "./types";

/** A code a phone's camera can read, drawn as one path. */
export function QR({
  value,
  level,
  shape = "square",
  colour,
  ground,
  picture,
  label,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: QRProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const code = useMemo(() => codeOf({ value, level, shape, picture }), [value, level, shape, picture]);

  // The colours may come from a stylesheet, so it's the browser that's asked what they came to.
  useEffect(() => {
    if (!root.current) return;
    const seen = readCssColours(root.current, ["--anwyn-qr-colour", "--anwyn-qr-ground"]);
    if (seen?.[3] === 255 && seen[7] === 255) checkColours(seen.subarray(0, 3), seen.subarray(4, 7));
  });

  const chosen: Record<string, string> = {};
  if (colour) chosen["--anwyn-qr-colour"] = colour;
  if (ground) chosen["--anwyn-qr-ground"] = ground;

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-qr", className)}
      style={{ ...chosen, ...style }}
      data-anwyn-theme={theme}
      role="img"
      aria-label={code ? (label ?? `QR code: ${value}`) : "Too long for a QR code"}
    >
      {code ? (
        <svg viewBox={`0 0 ${code.side} ${code.side}`} aria-hidden="true" focusable="false">
          <path d={code.path} fillRule="evenodd" />
          {code.picture ? (
            <image
              href={picture}
              x={code.picture.at}
              y={code.picture.at}
              width={code.picture.side}
              height={code.picture.side}
              preserveAspectRatio="xMidYMid slice"
            />
          ) : null}
        </svg>
      ) : (
        <span aria-hidden="true">Too long for a QR code</span>
      )}
    </div>
  );
}
