import { useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { Screen } from "./screen";
import type { BrowserProps } from "./types";
import { useLean } from "./use-lean";

/** A browser's window with your page in it, laid out as wide as you say. */
export function Browser({
  colour = "silver",
  tilt = false,
  theme = "auto",
  address,
  width = 1280,
  height = 780,
  className,
  style,
  ref,
  children,
  src,
  as,
  label,
  scroll,
  labels,
  ...rest
}: BrowserProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const calm = useReducedMotion();
  useLean(root, tilt !== false && !calm);
  const inside = { children, src, as, label, scroll, labels } as Parameters<typeof Screen>[0];
  return (
    <div
      {...rest}
      ref={rootRef}
      className={cx("anwyn-frames", className)}
      style={{ "--page-w": width, "--page-h": height, ...style } as CSSProperties}
      data-anwyn-theme={theme}
      data-anwyn-frame="browser"
      data-anwyn-colour={colour}
      data-anwyn-tilt={tilt === true ? "left" : tilt || undefined}
    >
      <div className="anwyn-frames-in">
        <div className="anwyn-frames-body">
          <div className="anwyn-frames-shadow" aria-hidden="true" />
          <div className="anwyn-frames-window">
            <div className="anwyn-frames-bar" aria-hidden="true">
              <svg viewBox="0 0 92 24" focusable="false">
                <path d="m13 6-6 6 6 6M41 6l6 6-6 6M85 8.3A7 7 0 1 0 86 14M85.5 4.5v4.2h-4.2" />
              </svg>
              <div className="anwyn-frames-address">
                {address ? (
                  <>
                    <svg viewBox="0 0 16 16" focusable="false">
                      <path d="M5 7V5a3 3 0 0 1 6 0v2M4 7h8v6H4z" />
                    </svg>
                    <span dir="ltr">{address}</span>
                  </>
                ) : null}
              </div>
              <svg viewBox="0 0 92 24" focusable="false">
                <path d="M52 6v12M46 12h12M79 12h.01M85 12h.01M73 12h.01" />
              </svg>
            </div>
            <Screen {...inside} frame={root} />
          </div>
        </div>
      </div>
    </div>
  );
}
