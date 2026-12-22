import type { CSSProperties, ReactNode } from "react";

export type Kind = "obj" | "key" | "keydash" | "dim" | "con" | "pad" | "grid";
type Pt = readonly [number, number];

const SOLID: ReadonlySet<Kind> = new Set(["obj", "key", "dim"]);
const order = (i = 0) => ({ "--i": i }) as CSSProperties;
const stroke = (kind: Kind) => ({
  className: `bp-${kind} ${SOLID.has(kind) ? "bp-draw" : "bp-fade"}`,
  pathLength: SOLID.has(kind) ? 1 : undefined,
});
const r2 = (n: number) => Math.round(n * 100) / 100;

/** The sheet: viewBox 0 0 320 200, and the note line at the bottom. */
export function Sheet({ note, children }: { note?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 200" className="blueprint" aria-hidden="true" focusable="false">
      {children}
      {note ? (
        <text x={16} y={188} className="bp-note bp-fade" style={order(40)}>
          {note}
        </text>
      ) : null}
    </svg>
  );
}

export function Line({ a, b, kind = "obj", i }: { a: Pt; b: Pt; kind?: Kind; i?: number }) {
  return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...stroke(kind)} style={order(i)} />;
}

export function Path({ d, kind = "obj", i }: { d: string; kind?: Kind; i?: number }) {
  return <path d={d} {...stroke(kind)} style={order(i)} />;
}

/** A smooth-enough polyline through sampled points. */
export function Curve({ points, kind = "obj", i }: { points: readonly Pt[]; kind?: Kind; i?: number }) {
  const d = points.map((p, k) => `${k ? "L" : "M"}${r2(p[0])} ${r2(p[1])}`).join(" ");
  return <Path d={d} kind={kind} i={i} />;
}

export function Frame({
  x,
  y,
  w,
  h,
  r = 0,
  kind = "obj",
  i,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  kind?: Kind;
  i?: number;
}) {
  return <rect x={x} y={y} width={w} height={h} rx={r} {...stroke(kind)} style={order(i)} />;
}

export function Ring({ c, r, kind = "obj", i }: { c: Pt; r: number; kind?: Kind; i?: number }) {
  return <circle cx={c[0]} cy={c[1]} r={r} {...stroke(kind)} style={order(i)} />;
}

/** A filled shape: "fill" (faint), "line" (dark), "soft" (accent tint), "key" (accent). */
export function Fill({ d, tone = "fill", i }: { d: string; tone?: "fill" | "line" | "soft" | "key"; i?: number }) {
  return <path d={d} className={`bp-${tone === "fill" ? "fill" : `fill-${tone}`} bp-fade`} style={order(i)} />;
}

export function Label({
  at,
  children,
  anchor = "start",
  rotate = 0,
  small = false,
  i = 30,
}: {
  at: Pt;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  rotate?: number;
  small?: boolean;
  i?: number;
}) {
  return (
    <text
      x={at[0]}
      y={at[1]}
      textAnchor={anchor}
      dominantBaseline="middle"
      transform={rotate ? `rotate(${rotate} ${at[0]} ${at[1]})` : undefined}
      className={`${small ? "bp-small" : "bp-label"} bp-fade`}
      style={order(i)}
    >
      {children}
    </text>
  );
}

/**
 * Dimension line between a and b, offset to one side. side 1: for a→b pointing right the dimension
 * sits above; pointing down, it sits to the right; pointing up, to the left. side -1 is the other side.
 */
export function Dim({
  a,
  b,
  label,
  offset = 8,
  side = 1,
  i = 20,
}: {
  a: Pt;
  b: Pt;
  label: string;
  offset?: number;
  side?: 1 | -1;
  i?: number;
}) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dy) || 1;
  const ux = dx / len,
    uy = dy / len,
    nx = uy * side,
    ny = -ux * side;
  const A: Pt = [a[0] + nx * offset, a[1] + ny * offset];
  const B: Pt = [b[0] + nx * offset, b[1] + ny * offset];
  // End ticks are 45° slashes, 5 long: u turned 45° anticlockwise on screen, half-length 2.5 (1.77 = 2.5 / √2).
  // They depend on the line's direction only, not on `side`. (A tick along n would lie on the extension line and vanish.)
  const tx = r2((ux + uy) * 1.77),
    ty = r2((uy - ux) * 1.77);
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle <= -90) angle += 180;
  return (
    <g>
      <Line a={[a[0] + nx * 2, a[1] + ny * 2]} b={[A[0] + nx * 2, A[1] + ny * 2]} kind="dim" i={i} />
      <Line a={[b[0] + nx * 2, b[1] + ny * 2]} b={[B[0] + nx * 2, B[1] + ny * 2]} kind="dim" i={i} />
      <Line a={A} b={B} kind="dim" i={i + 1} />
      <Line a={[A[0] - tx, A[1] - ty]} b={[A[0] + tx, A[1] + ty]} kind="dim" i={i + 1} />
      <Line a={[B[0] - tx, B[1] - ty]} b={[B[0] + tx, B[1] + ty]} kind="dim" i={i + 1} />
      <Label at={[(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]} anchor="middle" rotate={angle} i={i + 2}>
        {label}
      </Label>
    </g>
  );
}

/** Four handles on the corners of the selected object. */
export function Handles({ x, y, w, h, i = 28 }: { x: number; y: number; w: number; h: number; i?: number }) {
  const corners: Pt[] = [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h],
  ];
  return (
    <g className="bp-fade" style={order(i)}>
      {corners.map(([cx, cy]) => (
        <rect key={`${cx},${cy}`} x={cx - 2} y={cy - 2} width={4} height={4} className="bp-handle" />
      ))}
    </g>
  );
}

/** A label joined to a point by a thin line ending in a dot. */
export function Leader({
  from,
  to,
  label,
  anchor = "start",
  i = 26,
}: {
  from: Pt;
  to: Pt;
  label: string;
  anchor?: "start" | "middle" | "end";
  i?: number;
}) {
  return (
    <g>
      <Line a={from} b={to} kind="dim" i={i} />
      <circle cx={to[0]} cy={to[1]} r={1.2} className="bp-dot bp-fade" style={order(i)} />
      <Label at={[from[0] + (anchor === "start" ? 2 : anchor === "end" ? -2 : 0), from[1]]} anchor={anchor} i={i + 1}>
        {label}
      </Label>
    </g>
  );
}

export function Arrow({ a, b, kind = "dim", i }: { a: Pt; b: Pt; kind?: Kind; i?: number }) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const head = (s: number): Pt => [b[0] - 4 * Math.cos(t + s), b[1] - 4 * Math.sin(t + s)];
  const d = `M${r2(a[0])} ${r2(a[1])} L${r2(b[0])} ${r2(b[1])} M${r2(head(0.49)[0])} ${r2(head(0.49)[1])} L${r2(b[0])} ${r2(b[1])} L${r2(head(-0.49)[0])} ${r2(head(-0.49)[1])}`;
  return <Path d={d} kind={kind} i={i} />;
}

/** Arc between two directions in SVG degrees (0 = +x, clockwise), with a label outside it. */
export function Angle({
  c,
  r,
  from,
  to,
  label,
  i = 22,
}: {
  c: Pt;
  r: number;
  from: number;
  to: number;
  label: string;
  i?: number;
}) {
  const p = (deg: number, rr: number): Pt => [
    c[0] + rr * Math.cos((deg * Math.PI) / 180),
    c[1] + rr * Math.sin((deg * Math.PI) / 180),
  ];
  const [x0, y0] = p(from, r);
  const [x1, y1] = p(to, r);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const sweep = to > from ? 1 : 0;
  return (
    <g>
      <Path d={`M${r2(x0)} ${r2(y0)} A${r} ${r} 0 ${large} ${sweep} ${r2(x1)} ${r2(y1)}`} kind="dim" i={i} />
      <Label at={p((from + to) / 2, r + 7)} anchor="middle" i={i + 1}>
        {label}
      </Label>
    </g>
  );
}

/** A coil spring between a and b: `coils` zigzags of half-width `w`. */
export function Spring({
  a,
  b,
  coils = 7,
  w = 3.5,
  kind = "key",
  i,
}: {
  a: Pt;
  b: Pt;
  coils?: number;
  w?: number;
  kind?: Kind;
  i?: number;
}) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dy) || 1;
  const ux = dx / len,
    uy = dy / len,
    nx = -uy,
    ny = ux;
  const pts: Pt[] = [a, [a[0] + ux * 6, a[1] + uy * 6]];
  const body = len - 12;
  for (let k = 1; k <= coils * 2; k++) {
    const t = 6 + (body * k) / (coils * 2 + 1);
    const s = k % 2 ? w : -w;
    pts.push([a[0] + ux * t + nx * s, a[1] + uy * t + ny * s]);
  }
  pts.push([b[0] - ux * 6, b[1] - uy * 6], b);
  return <Curve points={pts} kind={kind} i={i} />;
}

/** A dial's tick scale: compass degrees (0 = up, clockwise). Majors every `major`°, labelled. */
export function Ticks({
  c,
  r,
  step = 5,
  major = 30,
  labels = true,
  i = 6,
}: {
  c: Pt;
  r: number;
  step?: number;
  major?: number;
  labels?: boolean;
  i?: number;
}) {
  const out: ReactNode[] = [];
  for (let a = 0; a < 360; a += step) {
    const big = a % major === 0;
    const s = Math.sin((a * Math.PI) / 180),
      k = -Math.cos((a * Math.PI) / 180);
    const len = big ? 6 : 3;
    out.push(
      <line
        key={a}
        x1={r2(c[0] + s * (r - len))}
        y1={r2(c[1] + k * (r - len))}
        x2={r2(c[0] + s * r)}
        y2={r2(c[1] + k * r)}
        className={`${big ? "bp-dim" : "bp-tick"} bp-fade`}
        style={order(i)}
      />,
    );
    if (big && labels)
      out.push(
        <Label key={`l${a}`} at={[c[0] + s * (r + 6), c[1] + k * (r + 6)]} anchor="middle" rotate={a} small i={i + 1}>
          {a}
        </Label>,
      );
  }
  return <g>{out}</g>;
}
