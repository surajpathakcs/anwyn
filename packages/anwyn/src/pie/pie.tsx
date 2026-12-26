import { useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useHydrated } from "../internal/hydrated";
import { useInView } from "../internal/in-view";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { partsOf, percents, slicePath, type Part } from "./parts";
import type { PieProps } from "./types";
import { useShares } from "./use-shares";

const OUTER = 100;
const HOLE = 68;
/** Between two parts, in the drawing's units. */
const GAP = 2.5;

const inkOf = (part: Part): CSSProperties =>
  ({
    "--anwyn-pie-ink":
      part.colour ?? (part.ink === 0 ? "var(--anwyn-pie-other)" : `var(--anwyn-pie-${String(part.ink)})`),
  }) as CSSProperties;

/** Parts of a whole, as a ring, a pie or a bar, with every number beside it. */
export function Pie({
  data,
  label,
  kind = "donut",
  most = 6,
  other = "Other",
  total = "Total",
  centre,
  format,
  locale = "en-US",
  theme = "auto",
  className,
  ref,
  ...rest
}: PieProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  const hydrated = useHydrated();
  const seen = useInView(root, { once: true, threshold: 0.35 });
  const [over, setOver] = useState<string | null>(null);

  const parts = partsOf(data, most, other);
  const values = parts.map(({ value }) => value);
  const sum = values.reduce((a, b) => a + b, 0);
  const hundredths = percents(values);
  const shares = useShares(parts.map(({ id, value }) => ({ id, share: sum > 0 ? value / sum : 0 })));
  const number = new Intl.NumberFormat(locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  /** A part too small to round up to 1 is still there. */
  const shareOf = (i: number): string =>
    hundredths[i] === 0 && values[i] > 0 ? `<${percent.format(0.01)}` : percent.format(hundredths[i] / 100);

  const active = parts.findIndex(({ id }) => id === over);
  const point = (id: string) => ({
    onPointerEnter: () => setOver(id),
    onPointerLeave: () => setOver(null),
    "data-anwyn-dim": active >= 0 && over !== id ? "" : undefined,
  });

  /** Where each part starts, as a share of the whole turn. */
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((at, { share }) => at + share, 0));
  return (
    <figure
      {...rest}
      ref={merged}
      className={cx("anwyn-pie", className)}
      data-anwyn-theme={theme}
      data-anwyn-kind={kind}
      data-anwyn-state={hydrated && !seen ? "waiting" : undefined}
    >
      {kind === "bar" ? (
        <div className="anwyn-pie-bar" aria-hidden="true">
          {parts.map((part, i) =>
            shares[i].share > 0 ? (
              <span key={part.id} style={{ ...inkOf(part), flexGrow: shares[i].share }} {...point(part.id)} />
            ) : null,
          )}
        </div>
      ) : (
        <div className="anwyn-pie-round" aria-hidden="true">
          <svg viewBox="-100 -100 200 200" focusable="false">
            {sum > 0 ? null : (
              <path
                className="anwyn-pie-none"
                fillRule="evenodd"
                d={slicePath(0, 1, OUTER, kind === "pie" ? 0 : HOLE, 0)}
              />
            )}
            {parts.map((part, i) => {
              const from = starts[i];
              return (
                <path
                  key={part.id}
                  className="anwyn-pie-slice"
                  fillRule="evenodd"
                  style={inkOf(part)}
                  d={slicePath(from, Math.min(1, from + shares[i].share), OUTER, kind === "pie" ? 0 : HOLE, GAP)}
                  {...point(part.id)}
                />
              );
            })}
          </svg>
          {kind === "donut" ? (
            <div className="anwyn-pie-centre" suppressHydrationWarning>
              {active >= 0 ? (
                <>
                  <strong>{shareOf(active)}</strong>
                  <span>{parts[active].name}</span>
                </>
              ) : (
                (centre ?? (
                  <>
                    <strong>{number.format(sum)}</strong>
                    <span>{total}</span>
                  </>
                ))
              )}
            </div>
          ) : null}
        </div>
      )}
      <table className="anwyn-pie-list">
        <caption style={srOnly}>{label}</caption>
        <tbody>
          {parts.map((part, i) => (
            <tr key={part.id} style={inkOf(part)} {...point(part.id)}>
              <th scope="row">{part.name}</th>
              <td suppressHydrationWarning>{number.format(part.value)}</td>
              <td suppressHydrationWarning>{shareOf(i)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
