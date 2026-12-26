import { useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { Screen } from "./screen";
import type { PhoneProps, TabletProps } from "./types";
import { useLean } from "./use-lean";

/** Slices of the metal between its front and its back. Together they are its thickness. */
const SLICES = Array.from({ length: 13 }, (_, i) => i);

/** The time that is on no one's mind. */
function Status(): ReactElement {
  return (
    <div className="anwyn-frames-status" aria-hidden="true">
      <span>10:24</span>
      <svg viewBox="0 0 66 14" focusable="false">
        <path d="M1.5 10.5v1M6 8.5v3M10.5 6v5.5M15 3v8.5" />
        <path d="M24 6.2a9 9 0 0 1 12.4 0M26.5 8.9a5.4 5.4 0 0 1 7.4 0M30.2 11.6h.01" />
        <rect x="43.7" y="2.2" width="18" height="9.6" rx="2.9" />
        <path className="anwyn-frames-charge" d="M46.6 7h8.5" />
        <path d="M64.4 5.8v2.4" />
      </svg>
    </div>
  );
}

function Device({
  kind,
  colour = "graphite",
  tilt = false,
  theme = "auto",
  status,
  className,
  ref,
  children,
  src,
  as,
  label,
  scroll,
  labels,
  ...rest
}: PhoneProps & { kind: "phone" | "tablet" }): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const calm = useReducedMotion();
  useLean(root, tilt !== false && !calm);
  const row = status ?? (src === undefined && kind === "phone" ? "above" : false);
  const inside = { children, src, as, label, scroll, labels } as Parameters<typeof Screen>[0];
  return (
    <div
      {...rest}
      ref={rootRef}
      className={cx("anwyn-frames", className)}
      data-anwyn-theme={theme}
      data-anwyn-frame={kind}
      data-anwyn-colour={colour}
      data-anwyn-tilt={tilt === true ? "left" : tilt || undefined}
      data-anwyn-status={row || undefined}
    >
      <div className="anwyn-frames-in">
        <div className="anwyn-frames-body">
          <div className="anwyn-frames-shadow" aria-hidden="true" />
          {tilt
            ? SLICES.map((i) => (
                <div
                  key={i}
                  className="anwyn-frames-slice"
                  aria-hidden="true"
                  style={{ "--at": i / (SLICES.length - 1) } as CSSProperties}
                />
              ))
            : null}
          <div className="anwyn-frames-keys" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="anwyn-frames-rail" aria-hidden="true" />
          <div className="anwyn-frames-glass">
            <Screen {...inside} frame={root} status={row ? <Status /> : null} />
            <div className="anwyn-frames-lens" aria-hidden="true" />
            <div className="anwyn-frames-shine" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A phone with your page alive in it, laid out 390 px wide. */
export const Phone = (props: PhoneProps): ReactElement => <Device {...props} kind="phone" />;

/** A tablet lying on its side, with your page in it, laid out 1180 px wide. */
export const Tablet = (props: TabletProps): ReactElement => <Device {...props} kind="tablet" />;
