// Pure: turns what was measured into shapes and labels. No React, no DOM.

/** A box in CSS px, relative to the measured element's border-box top-left, as drawn on screen. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Sides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** One descendant marked with data-anwyn-measure. */
export interface Marked {
  /** Its box as drawn, relative to the measured element's top-left. */
  box: Box;
  /** The attribute's value, trimmed ("" when the attribute has no value). */
  name: string;
  /** Its layout size in CSS px. */
  w: number;
  h: number;
}

export interface Measured {
  /** "box": a laid-out box. "inline": an inline element. "svg": an SVG element. "none": nothing to draw. */
  kind: "box" | "inline" | "svg" | "none";
  /** True when kind is "none" because the element has display: contents. */
  contents: boolean;
  /** The element's lowercase tag name. */
  tag: string;
  /** Drawn size: the bounding rectangle on screen, CSS px. */
  w: number;
  h: number;
  /** Layout size for the labels, CSS px. */
  sizeW: number;
  sizeH: number;
  /** Drawn px per layout px; 1 unless the element or an ancestor is scaled. */
  scaleX: number;
  scaleY: number;
  /** Layout px. Zero for inline and SVG elements. */
  padding: Sides;
  border: Sides;
  /** "flex row", "flex column", "grid 3 × 2", "grid", or "" for anything else. */
  layout: string;
  /** Computed row-gap and column-gap in layout px; 0 for "normal". */
  rowGap: number;
  columnGap: number;
  /** Line boxes of an inline element; 1 otherwise. */
  lines: number;
  /** Child element boxes (depth 1), drawn coordinates relative to the element. */
  parts: Box[];
  /** Child elements left out because of the part limit. */
  moreParts: number;
  marked: Marked[];
  /** Root font size in px, for rem. */
  rootPx: number;
}

/** Which side things go on, decided from the room around the element. */
export interface Flips {
  /** The width's dimension line goes under the element instead of above it. */
  widthBelow: boolean;
  /** The height's dimension line goes on the left instead of the right. */
  heightLeft: boolean;
  /** The note goes above the element instead of under it. */
  noteAbove: boolean;
}

export interface PlanOptions {
  unit: "px" | "rem";
  /** Label font size in px (from --anwyn-an-font-size). */
  fontSize: number;
  note: boolean;
  /** The `name` prop, or the element's tag. */
  name: string;
}

export type ShapeKind = "box" | "pad-fill" | "pad-edge" | "part" | "gap" | "marked" | "dim" | "handle";

export interface Shape {
  /** Stable React key. */
  key: string;
  kind: ShapeKind;
  d: string;
  /** Draw order (CSS --anwyn-an-i). */
  i: number;
}

export interface PlanLabel {
  key: string;
  text: string;
  /** Centre of the chip and the text. */
  x: number;
  y: number;
  /** Rotated 90° (reads top to bottom), for the height. */
  rotate: boolean;
  /** Chip size before rotation. */
  cw: number;
  ch: number;
  i: number;
}

export interface Plan {
  /** The element's drawn size (the svg's width and height). */
  w: number;
  h: number;
  shapes: Shape[];
  labels: PlanLabel[];
}

export const DIM = 14; // from the element's edge to a dimension line, px
export const EXT_GAP = 3; // extension lines start this far from the element
export const EXT_PAST = 3; // and run this far past the dimension line
export const SLASH = 2.5; // an end slash runs SLASH px along each axis from its centre
export const HANDLE = 6; // corner handle size
export const NOTE = 16; // from the element's edge (or the dimension line beside it) to the note's centre
export const CHAR = 0.62; // monospace advance, em (0.6 plus the 0.02em letter-spacing)
export const CHIP_X = 3; // chip padding, each side
export const CHIP_Y = 2;
export const MIN_BAND = 6; // padding bands thinner than this get no number
export const MIN_HANDLES = 16; // no handles on elements narrower or shorter than this
export const NOTE_MIN = 360; // the note may run this wide even under a narrower element (a card's full note is about 330)

/** A length for a label: px to one decimal ("320", "320.5"), or rem to three ("1.5", "0.625"). */
export function format(px: number, unit: "px" | "rem", rootPx: number): string {
  const v = unit === "rem" ? Math.round((px / rootPx) * 1000) / 1000 : Math.round(px * 10) / 10;
  return String(v === 0 ? 0 : v); // never "-0"
}

/** Four sides as CSS shorthand: "24", "24 32", "24 32 16" or "24 32 16 8". */
export function shorthand(top: string, right: string, bottom: string, left: string): string {
  if (left === right) {
    if (top === bottom) return top === right ? top : `${top} ${right}`;
    return `${top} ${right} ${bottom}`;
  }
  return `${top} ${right} ${bottom} ${left}`;
}

/** Number of tracks in a computed grid-template value ("120px 120px 120px" → 3, "none" → 0). Line names in [brackets] don't count. */
export function trackCount(value: string): number {
  if (!value || value === "none") return 0;
  return value
    .replace(/\[[^\]]*\]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export interface Gap extends Box {
  /** "x": a vertical band between side-by-side children; "y": a horizontal band between stacked ones. */
  axis: "x" | "y";
  /** The gap in layout px. */
  value: number;
}

/**
 * The visible space between neighbouring children: for each child, the nearest child to its right that
 * overlaps it vertically by at least 1px, and the nearest child below it that overlaps it horizontally.
 * Gaps under 0.5px (touching or overlapping children) are left out. Works for flex, grid and plain flow.
 */
export function findGaps(parts: readonly Box[], scaleX: number, scaleY: number): Gap[] {
  const out: Gap[] = [];
  for (let i = 0; i < parts.length; i++) {
    const a = parts[i];
    let right = -1;
    let rightD = Infinity;
    let below = -1;
    let belowD = Infinity;
    for (let j = 0; j < parts.length; j++) {
      if (j === i) continue;
      const b = parts[j];
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const dx = b.x - (a.x + a.w);
      const dy = b.y - (a.y + a.h);
      if (overlapY >= 1 && dx >= 0.5 && dx < rightD) {
        right = j;
        rightD = dx;
      }
      if (overlapX >= 1 && dy >= 0.5 && dy < belowD) {
        below = j;
        belowD = dy;
      }
    }
    if (right >= 0) {
      const b = parts[right];
      const top = Math.max(a.y, b.y);
      out.push({
        x: a.x + a.w,
        y: top,
        w: rightD,
        h: Math.min(a.y + a.h, b.y + b.h) - top,
        axis: "x",
        value: rightD / scaleX,
      });
    }
    if (below >= 0) {
      const b = parts[below];
      const left = Math.max(a.x, b.x);
      out.push({
        x: left,
        y: a.y + a.h,
        w: Math.min(a.x + a.w, b.x + b.w) - left,
        h: belowD,
        axis: "y",
        value: belowD / scaleY,
      });
    }
  }
  return out;
}

/** True when two boxes overlap or come within `pad` px of each other. */
export function overlaps(a: Box, b: Box, pad = 2): boolean {
  return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
}

/** The one-line note: name · size · padding · layout · gap · more · unit. */
export function noteText(m: Measured, name: string, unit: "px" | "rem"): string {
  const f = (v: number): string => format(v, unit, m.rootPx);
  const out = [name, `${f(m.sizeW)} × ${f(m.sizeH)}`];
  if (m.kind === "inline") out.push(m.lines > 1 ? `inline, ${m.lines} lines` : "inline");
  const p = m.padding;
  if (p.top || p.right || p.bottom || p.left) out.push(`p ${shorthand(f(p.top), f(p.right), f(p.bottom), f(p.left))}`);
  if (m.layout) out.push(m.layout);
  if (m.rowGap || m.columnGap)
    out.push(m.rowGap === m.columnGap ? `gap ${f(m.rowGap)}` : `gap ${f(m.rowGap)} ${f(m.columnGap)}`);
  if (m.moreParts) out.push(`+${m.moreParts} more`);
  out.push(unit);
  return out.join(" · ");
}

const r2 = (v: number): number => Math.round(v * 100) / 100;
/** A rectangle path through the given corners. */
const rect = (x: number, y: number, w: number, h: number): string =>
  `M${r2(x)} ${r2(y)}H${r2(x + w)}V${r2(y + h)}H${r2(x)}Z`;
/** A 1px outline lying just inside the edges x0..x1, y0..y1, on pixel centres so it's crisp. "" if too small. */
const edges = (x0: number, y0: number, x1: number, y1: number): string => {
  const a = Math.round(x0) + 0.5;
  const b = Math.round(y0) + 0.5;
  const c = Math.round(x1) - 0.5;
  const d = Math.round(y1) - 0.5;
  return c > a && d > b ? rect(a, b, c - a, d - b) : "";
};

const EMPTY: Plan = { w: 0, h: 0, shapes: [], labels: [] };

/** Turns a measurement into the shapes and labels of the drawing. The same input gives the same output. */
export function plan(m: Measured, o: PlanOptions, flips: Flips): Plan {
  if (m.kind === "none") return { ...EMPTY, shapes: [], labels: [] };
  const w = m.w;
  const h = m.h;
  const W = Math.round(w);
  const H = Math.round(h);
  const f = (v: number): string => format(v, o.unit, m.rootPx);
  const sx = m.scaleX;
  const sy = m.scaleY;
  const shapes: Shape[] = [];
  const add = (key: string, kind: ShapeKind, d: string, i: number): void => {
    if (d) shapes.push({ key, kind, d, i });
  };

  // Padding and content boxes, in drawn coordinates.
  const p = m.padding;
  const b = m.border;
  const px0 = b.left * sx;
  const py0 = b.top * sy;
  const px1 = w - b.right * sx;
  const py1 = h - b.bottom * sy;
  const cx0 = px0 + p.left * sx;
  const cy0 = py0 + p.top * sy;
  const cx1 = px1 - p.right * sx;
  const cy1 = py1 - p.bottom * sy;
  const isBox = m.kind === "box";
  const hasPad = isBox && (p.top > 0 || p.right > 0 || p.bottom > 0 || p.left > 0) && cx1 - cx0 >= 1 && cy1 - cy0 >= 1;

  if (hasPad) {
    add("pad-fill", "pad-fill", rect(px0, py0, px1 - px0, py1 - py0) + rect(cx0, cy0, cx1 - cx0, cy1 - cy0), 1);
    add("pad-edge", "pad-edge", edges(cx0, cy0, cx1, cy1), 2);
  }
  m.parts.forEach((part, k) => add(`part-${k}`, "part", edges(part.x, part.y, part.x + part.w, part.y + part.h), 2));
  const gaps = isBox ? findGaps(m.parts, sx, sy).filter((g) => g.w >= 1 && g.h >= 1) : [];
  gaps.forEach((g, k) => add(`gap-${k}`, "gap", rect(g.x, g.y, g.w, g.h), 3));
  m.marked.forEach((mk, k) =>
    add(`marked-${k}`, "marked", edges(mk.box.x, mk.box.y, mk.box.x + mk.box.w, mk.box.y + mk.box.h), 4),
  );
  add("box", "box", edges(0, 0, w, h), 0);

  // Dimension lines.
  const y = flips.widthBelow ? H + DIM + 0.5 : -DIM + 0.5;
  const ya = flips.widthBelow ? H + EXT_GAP : -EXT_GAP;
  const yb = flips.widthBelow ? y + EXT_PAST : y - EXT_PAST;
  const x0 = 0.5;
  const x1 = W - 0.5;
  const hasW = w >= 4;
  const hasH = h >= 4;
  if (hasW) {
    const n = r2;
    add(
      "dim-w",
      "dim",
      `M${n(x0)} ${n(ya)}V${n(yb)}M${n(x1)} ${n(ya)}V${n(yb)}M${n(x0)} ${n(y)}H${n(x1)}` +
        `M${n(x0 - SLASH)} ${n(y + SLASH)}L${n(x0 + SLASH)} ${n(y - SLASH)}M${n(x1 - SLASH)} ${n(y + SLASH)}L${n(x1 + SLASH)} ${n(y - SLASH)}`,
      5,
    );
  }
  const x = flips.heightLeft ? -DIM + 0.5 : W + DIM + 0.5;
  const xa = flips.heightLeft ? -EXT_GAP : W + EXT_GAP;
  const xb = flips.heightLeft ? x - EXT_PAST : x + EXT_PAST;
  const y0 = 0.5;
  const y1 = H - 0.5;
  if (hasH) {
    const n = r2;
    add(
      "dim-h",
      "dim",
      `M${n(xa)} ${n(y0)}H${n(xb)}M${n(xa)} ${n(y1)}H${n(xb)}M${n(x)} ${n(y0)}V${n(y1)}` +
        `M${n(x - SLASH)} ${n(y0 - SLASH)}L${n(x + SLASH)} ${n(y0 + SLASH)}M${n(x - SLASH)} ${n(y1 - SLASH)}L${n(x + SLASH)} ${n(y1 + SLASH)}`,
      5,
    );
  }

  // Handles.
  if (w >= MIN_HANDLES && h >= MIN_HANDLES) {
    const corners: [number, number][] = [
      [0.5, 0.5],
      [W - 0.5, 0.5],
      [0.5, H - 0.5],
      [W - 0.5, H - 0.5],
    ];
    corners.forEach(([cx, cy], k) =>
      add(`handle-${k}`, "handle", rect(cx - HANDLE / 2, cy - HANDLE / 2, HANDLE, HANDLE), 6),
    );
  }

  // Labels, placed greedily in priority order.
  const labels: PlanLabel[] = [];
  const placed: Box[] = [];
  const size = (text: string): { cw: number; ch: number } => ({
    cw: r2(Array.from(text).length * CHAR * o.fontSize + 2 * CHIP_X),
    ch: r2(o.fontSize + 2 * CHIP_Y),
  });
  const boxOf = (cx: number, cy: number, cw: number, ch: number, rotate: boolean): Box => {
    const bw = rotate ? ch : cw;
    const bh = rotate ? cw : ch;
    return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
  };
  const put = (
    key: string,
    text: string,
    cw: number,
    ch: number,
    cx: number,
    cy: number,
    rotate: boolean,
    i: number,
  ): void => {
    labels.push({ key, text, x: r2(cx), y: r2(cy), rotate, cw, ch, i });
    placed.push(boxOf(cx, cy, cw, ch, rotate));
  };
  /** Places the label at the first candidate that is free; returns whether it was placed. */
  const tryPlace = (key: string, text: string, candidates: [number, number][], i: number): boolean => {
    const { cw, ch } = size(text);
    for (const [cx, cy] of candidates) {
      const box = boxOf(cx, cy, cw, ch, false);
      if (!placed.some((q) => overlaps(box, q))) {
        put(key, text, cw, ch, cx, cy, false, i);
        return true;
      }
    }
    return false;
  };

  if (hasW) {
    const text = f(m.sizeW);
    const { cw, ch } = size(text);
    const cx = W >= cw + 2 * SLASH + 4 ? W / 2 : x1 + SLASH + 3 + cw / 2;
    put("w", text, cw, ch, cx, y, false, 7);
  }
  if (hasH) {
    const text = f(m.sizeH);
    const { cw, ch } = size(text);
    if (H >= cw + 2 * SLASH + 4) put("h", text, cw, ch, x, H / 2, true, 7);
    else put("h", text, cw, ch, flips.heightLeft ? x - SLASH - 3 - cw / 2 : x + SLASH + 3 + cw / 2, H / 2, false, 7);
  }
  if (o.note) {
    let text = noteText(m, o.name, o.unit);
    let { cw, ch } = size(text);
    const room = Math.max(W, NOTE_MIN);
    if (cw > room) {
      const keep = Math.floor((room - 2 * CHIP_X) / (CHAR * o.fontSize)) - 1;
      text = `${Array.from(text).slice(0, Math.max(0, keep)).join("")}…`;
      ({ cw, ch } = size(text));
    }
    const ny = flips.noteAbove
      ? flips.widthBelow
        ? -NOTE
        : -(DIM + NOTE)
      : flips.widthBelow
        ? H + DIM + NOTE
        : H + NOTE;
    put("note", text, cw, ch, cw / 2, ny, false, 8);
  }
  if (isBox) {
    const band = (v: number, s: number): boolean => v >= 1 && v * s >= MIN_BAND;
    const midX = (cx0 + cx1) / 2;
    const midY = (cy0 + cy1) / 2;
    if (band(p.top, sy)) tryPlace("pad-top", f(p.top), [[midX, (py0 + cy0) / 2]], 7);
    if (band(p.right, sx)) tryPlace("pad-right", f(p.right), [[(cx1 + px1) / 2, midY]], 7);
    if (band(p.bottom, sy)) tryPlace("pad-bottom", f(p.bottom), [[midX, (cy1 + py1) / 2]], 7);
    if (band(p.left, sx)) tryPlace("pad-left", f(p.left), [[(px0 + cx0) / 2, midY]], 7);
    for (const g of gaps) {
      const text = f(g.value);
      const key = `gap-${g.axis}-${text}`;
      if (labels.some((l) => l.key === key)) continue;
      const { cw, ch } = size(text);
      if (g.axis === "x" ? g.h < ch + 4 : g.w < cw + 4) continue;
      tryPlace(key, text, [[g.x + g.w / 2, g.y + g.h / 2]], 7);
    }
  }
  m.marked.forEach((mk, k) => {
    const text = mk.name ? `${mk.name} ${f(mk.w)} × ${f(mk.h)}` : `${f(mk.w)} × ${f(mk.h)}`;
    const { cw, ch } = size(text);
    tryPlace(
      `marked-${k}`,
      text,
      [
        [mk.box.x + cw / 2, mk.box.y - ch / 2 - 3],
        [mk.box.x + 3 + cw / 2, mk.box.y + 3 + ch / 2],
      ],
      7,
    );
  });

  return { w: r2(w), h: r2(h), shapes, labels };
}
