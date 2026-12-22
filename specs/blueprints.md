# Blueprint drawings

Every piece gets an original technical drawing of how it works: a spec sheet in thin grey strokes on warm off-white, with dimension lines, dashed construction, small blue selection handles and tiny monospace notes. The drawings live in the **docs app only**, never in the library. Each is used twice: as the piece's card on the docs home gallery, and as the "Blueprint" figure on its docs page.

The spirit is borrowed from engineering drawings in general. We copy nothing from any other site's diagrams: every drawing below is our own, of our own mechanisms.

Who builds what:
- F1 (FOUNDATION §6.5) writes `blueprint.css` (§2, §3 here) and `kit.tsx` (§4) completely, and a stub drawing per piece.
- The blueprint implementer then replaces the ten stubs with the drawings in §6. They touch nothing else.

Files: `apps/docs/app/_site/blueprint/{blueprint.css, kit.tsx, index.tsx, <slug>.tsx}`. All server components (no `"use client"`): static SVG, CSS-only motion.

---

## 1. The sheet

- One `<svg viewBox="0 0 320 200">` per drawing (16 : 10). Nothing is drawn outside x 8..312, y 8..196.
- Drawing area: x 16..304, y 14..172. The note line (§5) sits on the baseline y = 188.
- The svg is `aria-hidden="true"` and `focusable="false"`: on cards the link text names the piece; on pages the figcaption describes the drawing.
- Units below are viewBox units. On a card (about 340px wide) one unit is about 1px; on a page (max 36rem) about 1.8px.
- Composition: usually a main view on the left (x 16..196) and a secondary view or graph on the right (x 206..304). Leave air: never fill more than ~70% of the area.

## 2. The drawing language

### 2.1 Colours (CSS variables on `.blueprint`)

| Variable | Light | Dark | Used for |
|---|---|---|---|
| `--blueprint-paper` | `#f6f4ee` | `#171715` | the sheet background, label knock-outs |
| `--blueprint-line` | `#5f5c55` | `#b4b0a7` | object outlines (the thing itself) |
| `--blueprint-ink` | `#9a968d` | `#625f58` | dimensions, construction, ticks |
| `--blueprint-faint` | `#d9d5cb` | `#2c2b28` | grids, hatching, faint fills |
| `--blueprint-label` | `#6b675f` | `#8f8b83` | all text |
| `--blueprint-accent` | `#6d8fb3` | `#8eabc9` | handles, the key path (shadow, ripple, lit range) |
| `--blueprint-accent-soft` | `rgb(109 143 179 / 0.12)` | `rgb(142 171 201 / 0.14)` | tinted areas (selection, lit zone) |
| `--blueprint-handle` | `#ffffff` | `#171715` | handle fill |

Dark values apply under `@media (prefers-color-scheme: dark)` (the docs site follows the system).

Contrast: `--blueprint-label` on `--blueprint-paper` is 5.1:1 (light) and 5.3:1 (dark), above WCAG AA 4.5:1. (The earlier light value `#77736b` was 4.3:1.) The ink and faint colours are for lines, not text.

### 2.2 Strokes

| Class | Width | Colour | Dash | Meaning |
|---|---|---|---|---|
| `bp-obj` | 1.1 | line | solid | the object: frames, the sheet, the dial |
| `bp-key` | 1.1 | accent | solid | the one thing the drawing is about |
| `bp-keydash` | 0.8 | accent | `2 2` | secondary key path (rays, rings) |
| `bp-dim` | 0.6 | ink | solid | dimension lines, ticks, leaders, arrows |
| `bp-con` | 0.6 | ink | `2 2` | construction lines, hinges, thresholds |
| `bp-pad` | 0.6 | ink | `3 2` | inner padding boxes, content areas |
| `bp-grid` | 0.4 | faint | solid | grids and scales' minor lines |

All strokes: `fill: none; stroke-linecap: round; stroke-linejoin: round`. Filled shapes use `bp-fill` (fill `--blueprint-faint`), `bp-fill-line` (fill `--blueprint-line`) or `bp-fill-soft` (fill `--blueprint-accent-soft`), no stroke.

### 2.3 Text

- Font: `var(--font-geist-mono), ui-monospace, monospace`, `font-variant-numeric: tabular-nums`, `letter-spacing: 0.02em`, lowercase except single-letter axis names (N, S).
- Sizes: label 6.5 (`bp-label`), small 5 (`bp-small`, scale numbers), note 6.5 (`bp-note`).
- Every label knocks out the lines behind it: `paint-order: stroke; stroke: var(--blueprint-paper); stroke-width: 2.6; stroke-linejoin: round`.
- Labels are values and names, never sentences: `w-full`, `0.88p`, `alt 34°`, `k 50/s²`.

### 2.4 Marks

- **Dimension line**: offset 8 from the measured edge (default), with extension lines from 2 past the object to 2 past the dimension line; end ticks are 45° slashes 5 long, centred on the ends (on a line running right they lean like "/"; on a line running down, like "\"; the turn is the same relative to the line); label at the middle, reading along the line, rotated to stay upright.
- **Handle**: 4 × 4 square centred on a corner, fill `--blueprint-handle`, stroke accent 0.8. Only on the one "selected" object per drawing, corners only.
- **Leader**: a `bp-dim` line from a label to a point, ending in a 1.2-radius dot (fill ink) at the point.
- **Arrow**: a `bp-dim` line with an open head: two strokes 4 long at ±28° from the end.
- **Angle**: an arc (`bp-dim`) between two directions, label outside the arc at the middle angle, radius + 7.
- **Tick scale**: minor ticks every 5° (length 3, `bp-grid` width but ink colour), major every 30° (length 6, `bp-dim`), major labels in `bp-small`, rotated to read along the radius.

## 3. Motion: drawing itself in

At rest every drawing is complete and still. When its card is hovered or focused (or the page figure is hovered), it redraws itself once: solid strokes trace in, dashed lines and text fade in after them, in order.

- Solid strokes (`bp-obj`, `bp-key`, `bp-dim`) carry `pathLength="1"` and class `bp-draw`.
- Dashed strokes (`bp-con`, `bp-pad`, `bp-keydash`, `bp-grid`), fills, handles and text carry class `bp-fade` (their dash pattern can't use the dashoffset trick).
- Order: each element (or group) has `style={{ "--i": n }}`; n runs 0, 1, 2... in the order a draughtsman would draw it: object first, then construction, then key path, then dimensions, then labels.

`blueprint.css` (complete; F1 writes it exactly):

```css
/* Blueprint drawings: a spec-sheet language for the docs. Light and dark follow the system. */
.blueprint {
  --blueprint-paper: #f6f4ee;
  --blueprint-line: #5f5c55;
  --blueprint-ink: #9a968d;
  --blueprint-faint: #d9d5cb;
  --blueprint-label: #6b675f;
  --blueprint-accent: #6d8fb3;
  --blueprint-accent-soft: rgb(109 143 179 / 0.12);
  --blueprint-handle: #ffffff;
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

@media (prefers-color-scheme: dark) {
  .blueprint {
    --blueprint-paper: #171715;
    --blueprint-line: #b4b0a7;
    --blueprint-ink: #625f58;
    --blueprint-faint: #2c2b28;
    --blueprint-label: #8f8b83;
    --blueprint-accent: #8eabc9;
    --blueprint-accent-soft: rgb(142 171 201 / 0.14);
    --blueprint-handle: #171715;
  }
}

.blueprint-frame {
  aspect-ratio: 320 / 200;
  border-radius: 0.6rem;
  background: var(--blueprint-paper, #f6f4ee);
  overflow: hidden;
}
.blueprint-frame-page {
  max-width: 36rem;
  margin-inline: auto;
  border: 1px solid var(--color-rule, #e7e5e0);
}
@media (prefers-color-scheme: dark) {
  .blueprint-frame { background: #171715; }
}

.blueprint :is(.bp-obj, .bp-key, .bp-keydash, .bp-dim, .bp-con, .bp-pad, .bp-grid) {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.blueprint .bp-obj { stroke: var(--blueprint-line); stroke-width: 1.1; }
.blueprint .bp-key { stroke: var(--blueprint-accent); stroke-width: 1.1; }
.blueprint .bp-keydash { stroke: var(--blueprint-accent); stroke-width: 0.8; stroke-dasharray: 2 2; }
.blueprint .bp-dim { stroke: var(--blueprint-ink); stroke-width: 0.6; }
.blueprint .bp-con { stroke: var(--blueprint-ink); stroke-width: 0.6; stroke-dasharray: 2 2; }
.blueprint .bp-pad { stroke: var(--blueprint-ink); stroke-width: 0.6; stroke-dasharray: 3 2; }
.blueprint .bp-grid { stroke: var(--blueprint-faint); stroke-width: 0.4; }
.blueprint .bp-tick { stroke: var(--blueprint-ink); stroke-width: 0.4; }
.blueprint .bp-fill { fill: var(--blueprint-faint); }
.blueprint .bp-fill-line { fill: var(--blueprint-line); }
.blueprint .bp-fill-soft { fill: var(--blueprint-accent-soft); }
.blueprint .bp-fill-key { fill: var(--blueprint-accent); }
.blueprint .bp-dot { fill: var(--blueprint-ink); }
.blueprint .bp-handle { fill: var(--blueprint-handle); stroke: var(--blueprint-accent); stroke-width: 0.8; }

.blueprint text {
  font-family: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  fill: var(--blueprint-label);
  paint-order: stroke;
  stroke: var(--blueprint-paper);
  stroke-width: 2.6;
  stroke-linejoin: round;
}
.blueprint .bp-label, .blueprint .bp-note { font-size: 6.5px; }
.blueprint .bp-small { font-size: 5px; }

/* Solid strokes trace in; everything else fades in after them. */
.blueprint .bp-draw { stroke-dasharray: 1; stroke-dashoffset: 0; }

@media (prefers-reduced-motion: no-preference) {
  :is(.blueprint-card:hover, .blueprint-card:focus-visible, .blueprint-frame-page:hover) .bp-draw {
    animation: blueprint-draw 900ms cubic-bezier(0.65, 0, 0.35, 1) both;
    animation-delay: calc(var(--i, 0) * 45ms);
  }
  :is(.blueprint-card:hover, .blueprint-card:focus-visible, .blueprint-frame-page:hover) .bp-fade {
    animation: blueprint-fade 500ms ease both;
    animation-delay: calc(300ms + var(--i, 0) * 45ms);
  }
}

@keyframes blueprint-draw {
  from { stroke-dashoffset: 1; }
}
@keyframes blueprint-fade {
  from { opacity: 0; }
}
```

Reduced motion: the media query above is the whole story; with reduced motion the drawing is always the complete still sheet.

## 4. The kit (`kit.tsx`, F1 writes it)

All coordinates in viewBox units. `i` is the draw order (§3). Every primitive renders exactly one element or one `<g>`.

```tsx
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
      {note ? <text x={16} y={188} className="bp-note bp-fade" style={order(40)}>{note}</text> : null}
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

export function Frame({ x, y, w, h, r = 0, kind = "obj", i }: { x: number; y: number; w: number; h: number; r?: number; kind?: Kind; i?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={r} {...stroke(kind)} style={order(i)} />;
}

export function Ring({ c, r, kind = "obj", i }: { c: Pt; r: number; kind?: Kind; i?: number }) {
  return <circle cx={c[0]} cy={c[1]} r={r} {...stroke(kind)} style={order(i)} />;
}

/** A filled shape: "fill" (faint), "line" (dark), "soft" (accent tint), "key" (accent). */
export function Fill({ d, tone = "fill", i }: { d: string; tone?: "fill" | "line" | "soft" | "key"; i?: number }) {
  return <path d={d} className={`bp-${tone === "fill" ? "fill" : `fill-${tone}`} bp-fade`} style={order(i)} />;
}

export function Label({ at, children, anchor = "start", rotate = 0, small = false, i = 30 }: { at: Pt; children: ReactNode; anchor?: "start" | "middle" | "end"; rotate?: number; small?: boolean; i?: number }) {
  return (
    <text x={at[0]} y={at[1]} textAnchor={anchor} dominantBaseline="middle" transform={rotate ? `rotate(${rotate} ${at[0]} ${at[1]})` : undefined} className={`${small ? "bp-small" : "bp-label"} bp-fade`} style={order(i)}>
      {children}
    </text>
  );
}

/**
 * Dimension line between a and b, offset to one side. side 1: for a→b pointing right the dimension
 * sits above; pointing down, it sits to the right; pointing up, to the left. side -1 is the other side.
 */
export function Dim({ a, b, label, offset = 8, side = 1, i = 20 }: { a: Pt; b: Pt; label: string; offset?: number; side?: 1 | -1; i?: number }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = uy * side, ny = -ux * side;
  const A: Pt = [a[0] + nx * offset, a[1] + ny * offset];
  const B: Pt = [b[0] + nx * offset, b[1] + ny * offset];
  // End ticks are 45° slashes, 5 long: u turned 45° anticlockwise on screen, half-length 2.5 (1.77 = 2.5 / √2).
  // They depend on the line's direction only, not on `side`. (A tick along n would lie on the extension line and vanish.)
  const tx = r2((ux + uy) * 1.77), ty = r2((uy - ux) * 1.77);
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
      <Label at={[(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]} anchor="middle" rotate={angle} i={i + 2}>{label}</Label>
    </g>
  );
}

/** Four handles on the corners of the selected object. */
export function Handles({ x, y, w, h, i = 28 }: { x: number; y: number; w: number; h: number; i?: number }) {
  const corners: Pt[] = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
  return (
    <g className="bp-fade" style={order(i)}>
      {corners.map(([cx, cy]) => <rect key={`${cx},${cy}`} x={cx - 2} y={cy - 2} width={4} height={4} className="bp-handle" />)}
    </g>
  );
}

/** A label joined to a point by a thin line ending in a dot. */
export function Leader({ from, to, label, anchor = "start", i = 26 }: { from: Pt; to: Pt; label: string; anchor?: "start" | "middle" | "end"; i?: number }) {
  return (
    <g>
      <Line a={from} b={to} kind="dim" i={i} />
      <circle cx={to[0]} cy={to[1]} r={1.2} className="bp-dot bp-fade" style={order(i)} />
      <Label at={[from[0] + (anchor === "start" ? 2 : anchor === "end" ? -2 : 0), from[1]]} anchor={anchor} i={i + 1}>{label}</Label>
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
export function Angle({ c, r, from, to, label, i = 22 }: { c: Pt; r: number; from: number; to: number; label: string; i?: number }) {
  const p = (deg: number, rr: number): Pt => [c[0] + rr * Math.cos((deg * Math.PI) / 180), c[1] + rr * Math.sin((deg * Math.PI) / 180)];
  const [x0, y0] = p(from, r);
  const [x1, y1] = p(to, r);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const sweep = to > from ? 1 : 0;
  return (
    <g>
      <Path d={`M${r2(x0)} ${r2(y0)} A${r} ${r} 0 ${large} ${sweep} ${r2(x1)} ${r2(y1)}`} kind="dim" i={i} />
      <Label at={p((from + to) / 2, r + 7)} anchor="middle" i={i + 1}>{label}</Label>
    </g>
  );
}

/** A coil spring between a and b: `coils` zigzags of half-width `w`. */
export function Spring({ a, b, coils = 7, w = 3.5, kind = "key", i }: { a: Pt; b: Pt; coils?: number; w?: number; kind?: Kind; i?: number }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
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
export function Ticks({ c, r, step = 5, major = 30, labels = true, i = 6 }: { c: Pt; r: number; step?: number; major?: number; labels?: boolean; i?: number }) {
  const out: ReactNode[] = [];
  for (let a = 0; a < 360; a += step) {
    const big = a % major === 0;
    const s = Math.sin((a * Math.PI) / 180), k = -Math.cos((a * Math.PI) / 180);
    const len = big ? 6 : 3;
    out.push(<line key={a} x1={r2(c[0] + s * (r - len))} y1={r2(c[1] + k * (r - len))} x2={r2(c[0] + s * r)} y2={r2(c[1] + k * r)} className={`${big ? "bp-dim" : "bp-tick"} bp-fade`} style={order(i)} />);
    if (big && labels) out.push(<Label key={`l${a}`} at={[c[0] + s * (r + 6), c[1] + k * (r + 6)]} anchor="middle" rotate={a} small i={i + 1}>{a}</Label>);
  }
  return <g>{out}</g>;
}
```

Implementers may add small private helpers inside their own drawing file, but no new kit primitives.

## 5. The note line

One line of `bp-note` text at (16, 188), items separated by ` · ` (space, middle dot, space). Lowercase, values with units, at most ~64 characters so it fits at 6.5px across 288 units. Given for each drawing below.

## 6. The ten drawings

Each is `apps/docs/app/_site/blueprint/<slug>.tsx`, exporting the named component from FOUNDATION §6.5, returning one `<Sheet note="...">`. Coordinates are exact unless marked "about". Where a curve is defined by a formula, sample it at the step given and pass the points to `<Curve>` (computed at render time on the server; plain arithmetic, deterministic).

Draw order numbers (`i`) are given in brackets.

### 6.1 Letter (`letter.tsx`, `LetterBlueprint`)

Left, the open sheet in front view:
- Sheet `Frame` x 40, y 16, w 96, h 152 [0]. `Handles` on it [28].
- Fold lines `con` across the sheet at y 62.4 and y 115.2, from x 40 to 136 [4].
- Text lines inside (suggesting writing): `Line kind="grid"` at x 50..126 for y = 26, 32, 38, 44, 50, 56, 72, 78, 84, 90, 96, 102, 108, 124, 130, 136 (stop the last at x 100) [2].
- Inner padding `Frame kind="pad"` x 46, y 21, w 84, h 142 [3].
- Vertical `Dim`s on the left of the sheet, a = (40, y0), b = (40, y1), `side={-1}`, offset 8: y 16→62.4 label `t`, y 62.4→115.2 label `p`, y 115.2→168 label `p` [20].
- `Label` at (88, 176), middle: `open` [30].

Right top, the folded packet in front view:
- Packet `Frame` x 184, y 30, w 96, h 52.8 [5]; T's back covers it to y 76.4: `Line obj` from (184, 76.4) to (280, 76.4) [6] (T's free edge).
- Strip below the edge: `Fill tone="fill"` rect path from (184, 76.4) to (280, 82.8) [7].
- Seal: `Ring kind="key"` centre (232, 76.4), r 7 [8], plus a jagged crack `Curve kind="key"` through (225, 76.9), (227.5, 75.6), (230, 77.2), (232.5, 75.7), (235, 77), (237.5, 75.8), (239, 76.4) [9].
- Vertical `Dim`s on the right of the packet, a = (280, 30), `side={1}`: to b = (280, 82.8) offset 8, label `p`; to b = (280, 76.4) offset 18, label `0.88p` [20].
- `Leader` from (250, 100) to (236, 80), label `seal on t's edge` [26].

Right bottom, the side profile (left = packet top, right = packet bottom):
- M: `Line obj` (184, 152) → (280, 152) [10].
- B, folded up from the bottom hinge: arc `Path obj` `M280 152 A2 2 0 0 0 280 148` [11], then `Line obj` (280, 148) → (184, 148) [11].
- T, folded down from the top hinge, outside B: arc `Path obj` `M184 152 A6 6 0 0 1 184 140` [12], `Line obj` (184, 140) → (268.5, 140) [12].
- Seal in profile: `Fill tone="key"` path `M266 139 h5 v10 h-5 z` [13].
- Labels (small, middle): `t` at (226, 136), `b` at (226, 144.5), `m` at (226, 157) [30]; `side` at (232, 168) [30].
- `Arrow kind="dim"` (140, 60) → (176, 52) [24] (from sheet to packet) with `Label` small at (158, 48) middle: `fold` [30].

Note: `t 0.88p · p = h / 2.88 · b folds first · seal opens with t`

### 6.2 Pond (`pond.tsx`, `PondBlueprint`)

Left, the photo frame from above:
- `Frame` x 24, y 20, w 172, h 144 [0]; `Handles` [28].
- Simulation grid in the top-left corner only: `Line kind="grid"` verticals at x = 24 + 8k for k = 1..6 from y 20 to 68, horizontals at y = 20 + 8k for k = 1..6 from x 24 to 72 [1]. `Label` small at (28, 74): `cell 3–6px` [30].
- Ripple rings centred (110, 92): `Ring kind="key"` r 14 [5]; `Ring kind="keydash"` r 26, 38, 50 [6, 7, 8].
- Pointer trail: `Curve kind="con"` through (40, 150), (62, 140), (84, 122), (102, 102) [4]; small `Ring kind="keydash"` r 4 at (62, 140) and (84, 122) [9].
- `Leader` from (150, 30) to (124, 92), label `stone` [26] (pointing at the inner ring's right edge: (124, 92)).

Right, a cross-section of the surface:
- Surface `Curve kind="key"`: for x from 212 to 304 step 2, y = 70 − 7·cos((x − 258)·0.55)·exp(−|x − 258| / 22) [10].
- Image plane `Line kind="con"` (210, 124) → (306, 124) [11]; `Label` small (306, 131) end: `image` [30].
- Unbent ray `Line kind="con"` (266, 34) → (266, 124) [12].
- Bent ray: from the surface point (266, y(266)) to (277, 124): `Line kind="key"` [13]; the incoming part `Line kind="key"` (266, 34) → (266, y(266)) [13].
- `Dim` from (266, 124) to (277, 124), offset 8, side -1 (below), label `δ` [20].
- `Label` (212, 52): `h(x, y)` [30].

Note: `≤ 30k cells · 60 hz · damping 0.985 · δ = ∇h × 18px`

### 6.3 Sundial (`sundial.tsx`, `SundialBlueprint`)

Left, the dial from above (north up), centre C = (110, 96):
- Dial `Ring obj` r 66 [0]; rim `Ring obj` r 72 [1].
- `Ticks` c C, r 72, step 5, major 30, labels true [6]. `Label` (110, 14) middle: `N` [30].
- Today's day curve: `Curve kind="con"` through the quadratic `M 52 66 Q 110 26 168 66` sampled at 20 points [8]; hour dots: `circle` r 1.4 class `bp-dot bp-fade` at t = 0.1, 0.3, 0.5, 0.7, 0.9 along it [9].
- Shadow: `Fill tone="key"` wedge `M 108.6 97.4 L 76 62 L 111.4 94.6 Z` [10] (from the pin toward compass 315°, length 48).
- Pin: `circle` r 2.6 class `bp-fill-line bp-fade` at C [11].
- Azimuth: `Line kind="con"` from C toward compass 135° (the sun), to (140.4, 126.4) [12]; `Angle` c C, r 22, from −90 to 45, label `az 135°` [22].
- `Leader` from (150, 40) to (86, 70), label `shadow` [26].

Right, the pin in elevation (sun from the left):
- Ground `Line obj` (206, 150) → (304, 150) [13]; pin `Line obj` (222, 150) → (222, 118) [14].
- Sun `Ring obj` r 5 at (184, 90) [15].
- Ray `Line kind="keydash"` (188.8, 95.6) → (269.4, 150) [16].
- Shadow on the ground `Line kind="key"` (222, 150) → (269.4, 150), class key with stroke width as key [17].
- `Angle` c (269.4, 150), r 14, from 180 to 214, label `alt` [22] (the arc spans from the ground direction to the ray; 214° = 180° + 34°).
- `Dim` from (222, 150) to (222, 118), offset 8, side 1 (left), label `h` [20].
- `Dim` from (222, 150) to (269.4, 150), offset 9, side -1 (below), label `h / tan alt` [21].

Note: `dir = az + 180° · length = h / tan(alt) · rise/set at −0.833°`

### 6.4 Dust (`dust.tsx`, `DustBlueprint`)

Left, the picture as a grid:
- `Frame` x 24, y 24, w 128, h 128 [0]; `Handles` [28].
- Grid: `Line kind="grid"` every 8 units both ways inside the frame (15 lines each way) [1].
- A few cells shaded to suggest the picture: `Fill tone="fill"` squares 7 × 7 at cell origins (24 + 8c + 0.5, 24 + 8r + 0.5) for (c, r) in: (1,11),(2,11),(3,10),(4,10),(5,9),(6,9),(7,10),(8,11),(9,12),(10,12),(11,11),(12,10),(13,10),(2,12),(5,12),(8,13),(11,13),(13,12),(14,11) [2].
- Pointer at P = (100, 84): `Ring kind="key"` r 28 [5]; a 1.5 crosshair at P: two `Line kind="dim"` (97, 84)→(103, 84) and (100, 81)→(100, 87) [6].
- Displaced squares: for each of these (home cell centre → new position), draw a `Line kind="con"` from home to new, then a `Fill tone="line"` square of size 5 centred on the new position [10..13]: (92, 76)→(70, 60); (108, 76)→(128, 54); (116, 92)→(140, 100); (100, 100)→(102, 124); (84, 92)→(60, 98); (108, 108)→(124, 126); (92, 100)→(78, 118); (116, 76)→(134, 70). Home cells of these get an empty `Frame kind="grid"` 7 × 7 [3].
- `Line kind="dim"` from P to (128, 84) (the radius) [7] and `Label` small (114, 80) middle: `r` [30].

Right, the spring home, and its return:
- Home square `Frame obj` 8 × 8 at (212, 52) [14]; displaced square `Fill tone="line"` 6 × 6 at (271, 33) [15]; `Spring` a (220, 56) b (271, 36) [16].
- `Label` (210, 70): `home` [30]; `Label` (280, 30): `offset` [30].
- Labels small: (238, 30): `k 50/s²`, (238, 76): `c 6.3/s` [30].
- Return graph: axes `Line kind="dim"` (210, 160) → (304, 160) and (210, 112) → (210, 160) [17]; `Label` small (304, 166) end: `1 s` [30].
- Curve `Curve kind="key"`: for t from 0 to 1.5 step 0.02: x = 210 + 62·t, y = 136 − 22·e^(−3.15t)·cos(6.33t) [18]. Rest line `Line kind="con"` (210, 136) → (304, 136) [19].

Note: `cell 6px · gap 1px · ≤ 40k squares · imagedata, dirty rect only`

### 6.5 Develop (`develop.tsx`, `DevelopBlueprint`)

Left, one instant photo, to scale (1 unit = 1mm):
- Frame `Frame obj` x 30, y 26, w 88, h 107, r 1 [0]; `Handles` [28].
- Image window `Frame obj` x 34.5, y 32, w 79, h 79 [1]; inside it `Fill tone="fill"` the same rect [2].
- Caption area `Frame kind="pad"` x 40, y 116, w 68, h 12 [3]; `Label` small (74, 122) middle: `caption` [30].
- `Dim` (30, 26) → (118, 26) offset 8 above (side 1), label `88` [20]; `Dim` (118, 26) → (118, 133) offset 8 right, label `107` [21]; `Dim` (34.5, 107) → (113.5, 107) offset 10, side 1 (so it sits inside the window, above its bottom edge), label `79` [22]; `Dim` (118, 111) → (118, 133) offset 18 right, label `22` [23].

Right, the development curves:
- Axes `Line kind="dim"`: (160, 140) → (300, 140) and (160, 140) → (160, 40) [10].
- Axis labels small: `0` at (160, 147) middle, `4s` at (230, 147) middle, `8s` at (300, 147) middle; `k` at (160, 34) middle (above the axis); `1` at (154, 44) end [30].
- Three curves, x = 160 + 140u, y = 140 − 96·k(u), for u from 0 to 1 step 0.01, k(u) = easeInOutSine(clamp((u − δ)/σ)):
  - blue: δ 0, σ 0.55, `Curve kind="key"` [11]; label `b` small, middle, at (237, 38), above where it reaches 1 [30].
  - green: δ 0.10, σ 0.60, `Curve kind="keydash"` [12]; label `g` at (258, 38), where it reaches 1.
  - red: δ 0.22, σ 0.68, `Curve kind="con"` [13]; label `r` at (286, 38), where it reaches 1. (All three run flat at k = 1 to the right edge, so each is labelled where it arrives.)
- Gamma marker: `Label` small (166, 56): `γ 2.2 → 1` [30].

Note: `out = k·cᵞ + base·(1 − k) · per channel · 8s · 0.7s apart`

### 6.6 Lit text (`lit-text.tsx`, `LitTextBlueprint`)

Left, the viewport with a paragraph inside:
- Viewport `Frame obj` x 24, y 16, w 164, h 156 [0].
- Paragraph `Frame kind="pad"` x 40, y 60, w 132, h 72 [1]; `Handles` on it [28].
- Words: six rows at y = 66, 78, 90, 102, 114, 126 (height 6); word widths per row (gap 4, starting x 44): row 1: 22, 14, 30, 18, 20; row 2: 16, 26, 12, 24, 22; row 3: 30, 10, 18, 28, 14; row 4: 20, 24, 16, 26; row 5: 12, 28, 22, 18, 20; row 6: 26, 18, 30. Total word index i counts left to right, top to bottom (29 words).
  - Words with i < 9: `Fill tone="line"` (lit) [2].
  - i = 9, 10, 11: `Fill tone="line"` with `opacity` 0.72, 0.48, 0.26 (the ramp) [3].
  - i ≥ 12: `Fill tone="fill"` (dim) [4].
- Start line `Line kind="con"` (24, 148.6) → (188, 148.6) [5]; end line `Line kind="con"` (24, 86.2) → (188, 86.2) [6]. (start = 0.85 of the viewport, end = 0.45.)
- Labels small at the right end: `start 0.85` at (192, 148.6), `end 0.45` at (192, 86.2) [30].

Right, progress:
- Track `Line kind="dim"` (250, 30) → (250, 160) [10]; filled part `Line kind="key"` (250, 160) → (250, 105.4) [11] (p = 0.42 of 130); `Label` (256, 105.4): `p 0.42` [30].
- `Label` small (236, 30) end: `1`; (236, 160) end: `0` [30].
- Ramp detail: three small squares at (276, 60), (276, 72), (276, 84), 6 × 6, `Fill tone="line"` with opacity 0.72, 0.48, 0.26 [12]; `Label` small (286, 72): `spread 3` [30].

Note: `p = (start − top) / (start − end + height) · words fade in threes`

### 6.7 Rose (`rose.tsx`, `RoseBlueprint`)

Left, the petal spiral from above, centre C = (100, 98):
- Spiral `Curve kind="obj"` [0]: for θ from 0 to 15π step 0.02: m = (3.6θ) mod 2π, cup = 1 − (1 − m/π)⁴ / 2, r = 62·e^(−θ/(8π))·cup; point (C.x + r·cos θ, C.y + r·sin θ).
- Petal boundaries: `Line kind="con"` from C outward at angles k·(2π/3.6) for k = 0..3, length 66 [2].
- `Label` small (100, 172) middle: `3.6 petals / turn` [30].
- Light direction `Arrow kind="dim"` (40, 30) → (62, 48) [24], `Label` small (36, 26) start: `light` [30].

Right, the grid it lands in:
- Grid `Frame obj` x 206, y 26, w 72, h 96 [5]; `Handles` [28]; grid lines `Line kind="grid"` every 6 units (11 vertical, 15 horizontal) [6].
- Shaded cells: 40 cells filled with `Fill tone="line"` at opacity steps 0.15, 0.35, 0.6, 0.85 chosen by `mulberry32(7)` (inline the PRNG in the file): for each cell (c, r) in the 12 × 16 grid whose centre lies within the ellipse centred (242, 64) with radii 26 × 28, opacity = one of the four steps by rand; skip cells where rand < 0.25 (the empty shadows) [7].
- `Dim` (206, 26) → (278, 26) offset 8 above, label `108` [20]; `Dim` (278, 26) → (278, 122) offset 8 right, label `144` [21].

Note: `r = e^(−θ/8π) · cup(3.6θ) · depth-sorted · 64 shades`

### 6.8 Holo card (`holo-card.tsx`, `HoloCardBlueprint`)

Exploded layers, back to front, each a `Frame` 64 × 90, r 5, offset (+12, −10) from the last:
- bg (44, 70) `kind="obj"` [0]; face (56, 60) `kind="pad"` [1]; sheen (68, 50) `kind="con"` [2]; foil (80, 40) `kind="con"` [3]; glare (92, 30) `kind="obj"` [4]. `Handles` on the glare layer [28].
- Inside the foil layer, the stripe: four `Line kind="grid"` at 115°, spaced 8 apart, clipped visually by keeping them inside the frame (from (84, 120) to (104, 76), then +8 in x each) [5].
- Pointer on the front layer: crosshair at (132, 62): `Line kind="dim"` (128, 62)→(136, 62) and (132, 58)→(132, 66) [6]; `Ring kind="keydash"` r 12 at (132, 62) (the glare's highlight) [7].
- Leaders to each layer's right edge, labels at x 214: `bg` → (108, 115) from (214, 150); `face · your content` → (120, 105) from (214, 136); `sheen` → (132, 95) from (214, 122); `foil · color-dodge` → (144, 85) from (214, 108); `glare · overlay` → (156, 75) from (214, 94) [26].
- `Dim` along the glare layer's top edge (92, 30) → (156, 30), offset 8, label `25em` [20]; `Dim` along its right edge (156, 30) → (156, 120), offset 8 (right), label `35em` [21].
- `Label` small (132, 50) middle: `mx 62% · my 40%` [30].

Note: `tilt ≤ 11° · foil and glare follow the pointer · sized in em`

### 6.9 Reading line (`reading-line.tsx`, `ReadingLineBlueprint`)

Left, the rail:
- Line `Line kind="obj"` (60, 24) → (60, 164) [0].
- Section marks, hollow squares `Frame obj` 5 × 5 centred at x 60, y = 36, 72, 120, 152 [1]; sub-marks `Frame obj` 3 × 3 at y = 84, 96 [2].
- Read part `Line kind="key"` (60, 24) → (60, 90) [3]; the pixel `Fill tone="key"` 6 × 6 centred (60, 90) [4]; lit marks (y 36, 72, 84): `Fill tone="line"` inside those squares [5].
- Labels to the right of the marks (x 70): `Line kind="grid"` bars standing for titles: lengths 46, 40, 30, 28, 52, 36 at the six mark heights [6].
- `Handles` around the rail's box x 52, y 20, w 72, h 148 [28].

Right, the article:
- Column `Frame kind="pad"` x 176, y 16, w 112, h 156 [7].
- Heading bars `Fill tone="line"` 40 × 3 at x 184, y = 22, 58, 118, 150 (sections) and 28 × 2 at y = 78, 96 (subsections); body text as `Line kind="grid"` rows every 6 units between them (x 184..280) [8].
- Correspondence: `Line kind="con"` from each heading's left end (176, y) to its mark (64, y_mark) for the six pairs (22→36, 58→72, 78→84, 96→96, 118→120, 150→152) [9].
- Reading line `Line kind="keydash"` (170, 88) → (296, 88) [10]; `Label` small (296, 82) end: `offset 100px` [30].
- `Dim` between headings 78 and 96 on the right edge of the column (x 288), offset 8, label `a → b` [20].

Note: `pixel = lerp(mark a, mark b, t) · t = (line − a) / (b − a)`

### 6.10 Anatomy (`anatomy.tsx`, `AnatomyBlueprint`)

What it shows: the piece measuring a real element (left), and where its drawing lives: a separate layer above the page, so the element gets no wrapper (right). The left view is itself drawn in Anatomy's own language, at 0.45 scale: an element 320 × 144 px with padding 24, a flex row of three 80px children and gaps of 16.

Left, the measured element:
- Element `Frame obj` x 32, y 40, w 144, h 64.8 [0]. `Handles` on it [28].
- Padding band `Fill tone="soft"` d `"M32 40 H176 V104.8 H32 Z M42.8 50.8 V94 H165.2 V50.8 Z"` (the inner rectangle runs the other way, so the band is a ring with the default nonzero fill) [2].
- Content edge `Frame kind="pad"` x 42.8, y 50.8, w 122.4, h 43.2 [3].
- Children `Frame kind="con"` at x 42.8, 86, 129.2; y 50.8; w 36; h 43.2 [4].
- Gaps `Fill tone="fill"` d `"M78.8 50.8 H86 V94 H78.8 Z M122 50.8 H129.2 V94 H122 Z"` [5].
- `Dim` (32, 40) → (176, 40), offset 8, side 1 (above), label `320` [20]; `Dim` (176, 40) → (176, 104.8), offset 8, side 1 (right), label `144` [21].
- Small `Label`s, anchor middle: `24` at (104, 45.4) (top band) and at (37.4, 72.4) (left band); `16` at (82.4, 72.4) (first gap) [30].
- Small `Label` at (32, 116), anchor start: `div · 320 × 144 · p 24 · flex row · gap 16 · px` (the piece's own note line) [30].

Right, the layers, exploded:
- Page plane `Path kind="obj"` d `"M210 150 L266 150 L298 126 L242 126 Z"` [10].
- The element on the page `Path kind="key"` d `"M234 144 L256 144 L268 135 L246 135 Z"` [11].
- Overlay plane `Path kind="con"` d `"M210 100 L266 100 L298 76 L242 76 Z"` [12].
- The drawing on the overlay `Path kind="keydash"` d `"M234 94 L256 94 L268 85 L246 85 Z"` [13].
- Projection lines `Line kind="con"`: (234, 144) → (234, 94), (256, 144) → (256, 94), (268, 135) → (268, 85), (246, 135) → (246, 85) [14].
- Small `Label`s: `overlay · aria-hidden` at (206, 68), anchor start; `page · no wrapper` at (206, 162), anchor start; `portal` at (300, 112), anchor end [30].

Note: `getBoundingClientRect · computed style · no wrapper box`

## 7. Done when

- All ten drawings match their description; every element has a draw order; the home gallery shows them at card size without clipping or overlapping labels, in light and dark.
- Hovering a card (or tabbing to it) redraws it once; with reduced motion nothing moves.
- No ids in any drawing; no client JavaScript; `next build` passes.
