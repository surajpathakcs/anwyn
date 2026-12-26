import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement } from "react";
import { Counter } from "../counter/counter";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useHydrated } from "../internal/hydrated";
import { useInView } from "../internal/in-view";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { areaPath, barPath, monotonePath, type Point } from "./path";
import { bands, nearest, niceTicks } from "./scale";
import type { ChartProps } from "./types";
import { useMorph } from "./use-morph";

/** The font size, in pixels, at which one unit of the drawing is one pixel. */
const EM = 15;

/** However few there are, a bar gets no wider than this. */
const WIDEST = 32;

/** Line, area and bar charts you can run a finger along. */
export function Chart({
  kind = "line",
  label,
  data,
  x,
  series,
  format,
  locale = "en-US",
  height = 240,
  yTicks = 3,
  stacked = false,
  standout,
  theme = "auto",
  className,
  ref,
  ...rest
}: ChartProps): ReactElement {
  const id = useDomId("anwyn-chart");
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const hydrated = useHydrated();
  const seen = useInView(root, { once: true, threshold: 0.35 });

  useEffect(() => {
    const el = plot.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const size = parseFloat(getComputedStyle(el).fontSize) || EM;
      if (el.clientWidth) setWidth(Math.round((el.clientWidth * EM) / size));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const number = new Intl.NumberFormat(locale, format);
  const names = data.map((row) => String(row[x] ?? ""));
  const values = series.map((s) => data.map((row) => Number(row[s.id]) || 0));
  const kinds = series.map((s) => s.kind ?? kind);
  /** Lines are never put on each other: a line shows its own height. */
  const pilesUp = (n: number): boolean => stacked && kinds[n] !== "line";
  // Each series' floor and top. Stacked ones stand on the sum of those before.
  const sums = { bar: data.map(() => 0), area: data.map(() => 0), line: [] as number[] };
  const spans = values.map((row, s) =>
    row.map((value, n): [number, number] => {
      const pile = sums[kinds[s]];
      const floor = pilesUp(s) ? (pile[n] ?? 0) : 0;
      if (pilesUp(s)) pile[n] = floor + value;
      return [floor, floor + value];
    }),
  );
  const all = spans.flat(2);
  const ticks = niceTicks(Math.min(0, ...all), Math.max(0, ...all), yTicks);
  const low = ticks[0] ?? 0;
  const range = (ticks.at(-1) ?? 1) - low;
  const share = (v: number): number => (v - low) / range;
  const shape = useMorph(spans.flatMap((s) => [s.map((p) => share(p[0])), s.map((p) => share(p[1]))]));

  /** With a bar among them, everything stands in the middle of its slot. */
  const bars = kinds.includes("bar");
  /** The bars that stand side by side. */
  const side = stacked ? 1 : kinds.filter((each) => each === "bar").length;
  const top = 12;
  const bottom = 26;
  const left = Math.max(...ticks.map((t) => number.format(t).length)) * 7 + 10;
  const ends = spans.map((s) => share(s.at(-1)?.[1] ?? 0) * (height - top - bottom)).sort((a, b) => a - b);
  const longest = Math.max(0, ...series.map((s) => s.name.length));
  const atEnd =
    !bars && series.length > 1 && width >= 420 && ends.every((y, n) => n === 0 || y - (ends[n - 1] ?? 0) >= 16);
  const right = atEnd ? longest * 7 + 14 : 8;
  const wide = Math.max(1, width - left - right);
  const tall = height - top - bottom;
  const slot = bands(data.length, wide);
  const across = (n: number): number =>
    left + (bars ? slot.centre(n) : data.length < 2 ? wide / 2 : (n / (data.length - 1)) * wide);
  const up = (f: number): number => top + tall * (1 - f);
  const colour = (n: number): string => series[n]?.colour ?? `var(--anwyn-chart-${String((n % 4) + 1)})`;
  const tops = series.map((_, s) => shape[s * 2 + 1] ?? []);
  const floors = series.map((_, s) => shape[s * 2] ?? []);
  const points = (row: readonly number[]): Point[] => row.map((f, n) => [across(n), up(f)]);

  const places = series.map((_, n) => n);
  const lines = places.filter((n) => kinds[n] !== "bar");
  const lastBar = places.findLast((n) => kinds[n] === "bar");
  const loud = standout === undefined ? null : standout === "last" ? data.length - 1 : standout;
  const order = [...places.filter((n) => kinds[n] === "bar"), ...lines];

  const index = Math.min(at, Math.max(0, data.length - 1));
  // Names along the bottom thin out when there isn't room for them all.
  const every = Math.ceil((Math.max(1, ...names.map((n) => n.length)) * 7 + 8) / (wide / Math.max(1, data.length)));
  const said = data.length
    ? `${names[index] ?? ""}: ${series.map((s, n) => `${s.name} ${number.format(values[n]?.[index] ?? 0)}`).join(", ")}`
    : "";
  const beside = bars ? (side > 1 ? slot.step * 0.36 : slot.step * 0.3) : 12;
  const flip = across(index) > width / 2;
  // Where the label would sit, held so that neither edge leaves the plot. cqw is the plot, % the label.
  const at100 = (across(index) / width) * 100;
  const aside = flip ? `-100% - ${String(beside / EM)}em` : `${String(beside / EM)}em`;

  const point = (clientX: number): void => {
    const box = plot.current?.getBoundingClientRect();
    if (!box?.width) return;
    const unit = ((clientX - box.left) / box.width) * width - left;
    setAt(nearest(unit, wide, data.length, bars));
    setOpen(true);
  };
  const key = (event: KeyboardEvent): void => {
    // Alt and an arrow is the browser going back.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: data.length - 1,
    }[event.key];
    // The first Escape closes the label, not whatever the chart is in.
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
    if (to === undefined) return;
    event.preventDefault();
    setAt(Math.max(0, Math.min(data.length - 1, to)));
    setOpen(true);
  };

  return (
    <figure
      {...rest}
      ref={merged}
      className={cx("anwyn-chart", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={hydrated && !seen ? "waiting" : undefined}
    >
      {series.length > 1 && !atEnd && (
        <div className="anwyn-chart-legend" aria-hidden="true">
          {series.map((s, n) => (
            <span
              key={s.id}
              style={{ "--anwyn-chart-ink": colour(n) } as CSSProperties}
              data-anwyn-dashed={s.dashed ? "" : undefined}
            >
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div
        ref={plot}
        className="anwyn-chart-plot"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, data.length - 1)}
        aria-valuenow={index}
        aria-valuetext={said}
        data-anwyn-open={open && data.length > 0 ? "" : undefined}
        onPointerDown={(e) => {
          e.currentTarget.dataset.anwynPointed = "";
          point(e.clientX);
        }}
        onPointerMove={(e) => point(e.clientX)}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setOpen(false);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          delete e.currentTarget.dataset.anwynPointed;
          key(e);
        }}
      >
        <svg
          viewBox={`0 0 ${String(width)} ${String(height)}`}
          style={{ height: `${String(height / EM)}em` }}
          aria-hidden="true"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line className="anwyn-chart-grid" x1={left} x2={left + wide} y1={up(share(tick))} y2={up(share(tick))} />
              <text x={left - 8} y={up(share(tick)) + 4} textAnchor="end" suppressHydrationWarning>
                {number.format(tick)}
              </text>
            </g>
          ))}
          {names.map(
            (name, n) =>
              n % every === 0 && (
                <text
                  key={n}
                  x={across(n)}
                  y={height - 6}
                  textAnchor={bars ? "middle" : n === 0 ? "start" : n === data.length - 1 ? "end" : "middle"}
                >
                  {name}
                </text>
              ),
          )}
          <line
            className="anwyn-chart-hair"
            y1={top}
            y2={top + tall}
            style={{ translate: `${String(across(index))}px` }}
          />
          {/* Bars first, so that a line lies over them. */}
          {order.map((i) => {
            const s = series[i];
            const piled = pilesUp(i);
            if (kinds[i] === "bar") {
              const each = Math.min(slot.step * 0.5, WIDEST * side) / side;
              const place = stacked ? 0 : kinds.slice(0, i).filter((k) => k === "bar").length;
              return (
                <g key={s.id} className="anwyn-chart-bars" style={{ fill: colour(i) }}>
                  {(tops[i] ?? []).map((f, n) => {
                    const floor = floors[i]?.[n] ?? 0;
                    return (
                      <path
                        key={n}
                        d={barPath(
                          across(n) - (each * side) / 2 + place * each + 1,
                          Math.max(1, each - 2),
                          up(floor),
                          up(f),
                          // On a pile, only the one on top is round.
                          stacked && i !== lastBar ? 0 : 5,
                        )}
                        data-anwyn-dim={(open ? n !== index : loud !== null && n !== loud) ? "" : undefined}
                      />
                    );
                  })}
                </g>
              );
            }
            const line = points(tops[i] ?? []);
            return (
              <g key={s.id} style={{ color: colour(i) }}>
                {kinds[i] === "area" && (
                  <>
                    <linearGradient id={`${id}-${String(i)}`} x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor="currentColor" stopOpacity={piled ? 0.5 : i === 0 ? 0.2 : 0} />
                      {!piled && i === 0 ? <stop offset="0.6" stopColor="currentColor" stopOpacity={0.05} /> : null}
                      <stop offset="1" stopColor="currentColor" stopOpacity={piled ? 0.5 : 0} />
                    </linearGradient>
                    <path
                      className="anwyn-chart-area"
                      fill={`url(#${id}-${String(i)})`}
                      d={areaPath(line, points(floors[i] ?? []))}
                    />
                  </>
                )}
                <path
                  className="anwyn-chart-line"
                  d={monotonePath(line)}
                  // A length of 1 is how it's drawn in; dashes are counted in pixels instead.
                  pathLength={s.dashed ? undefined : 1}
                  data-anwyn-dashed={s.dashed ? "" : undefined}
                />
              </g>
            );
          })}
          {/* Where it stands now. One point makes no line, so then each has its mark. */}
          {lines
            .filter((i) => data.length === 1 || (data.length > 1 && !bars && !stacked && i === 0))
            .map((i) => (
              <circle
                key={series[i].id}
                className="anwyn-chart-point"
                cx={across(data.length - 1)}
                cy={up(tops[i]?.at(-1) ?? 0)}
                r={3.5}
                style={{ fill: colour(i) }}
              />
            ))}
          {lines.map((i) => (
            <circle
              key={series[i].id}
              className="anwyn-chart-dot"
              r={3.5}
              style={{
                fill: colour(i),
                translate: `${String(across(index))}px ${String(up(tops[i]?.[index] ?? 0))}px`,
              }}
            />
          ))}
          {atEnd &&
            series.map((s, i) => (
              <text
                key={s.id}
                className="anwyn-chart-name"
                x={left + wide + 10}
                y={up(tops[i]?.at(-1) ?? 0) + 4}
                style={{ fill: colour(i) }}
              >
                {s.name}
              </text>
            ))}
        </svg>
        <div className="anwyn-chart-room" aria-hidden="true">
          <div
            className="anwyn-chart-tip"
            style={{
              left: `${String(at100)}%`,
              translate: `clamp(${String(-at100)}cqw, ${aside}, ${String(100 - at100)}cqw - 100%)`,
            }}
          >
            <strong>{names[index]}</strong>
            {series.map((s, i) => (
              <span
                key={s.id}
                style={{ "--anwyn-chart-ink": colour(i) } as CSSProperties}
                data-anwyn-dashed={s.dashed ? "" : undefined}
              >
                <span className="anwyn-chart-series">{s.name}</span>
                <Counter value={values[i]?.[index] ?? 0} format={format} locale={locale} />
              </span>
            ))}
          </div>
        </div>
      </div>
      <div style={srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{x}</th>
              {series.map((s) => (
                <th key={s.id} scope="col">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {names.map((name, n) => (
              <tr key={n}>
                <th scope="row">{name}</th>
                {series.map((s, i) => (
                  <td key={s.id} suppressHydrationWarning>
                    {number.format(values[i]?.[n] ?? 0)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
