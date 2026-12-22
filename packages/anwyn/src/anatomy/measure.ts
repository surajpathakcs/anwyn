// DOM reads only: what the browser laid out. Nothing here writes to the page.
import { trackCount, type Box, type Measured, type Sides } from "./plan";

export type { Marked, Measured } from "./plan";

export const MAX_PARTS = 24;
export const MAX_MARKED = 12;

/** A measurement plus the elements it was taken from, for the ResizeObserver. */
export interface Measurement extends Measured {
  /** The elements measured besides the root (parts, then marked). */
  watched: Element[];
}

const px = (value: string): number => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};
const sides = (cs: CSSStyleDeclaration, key: "padding" | "border"): Sides =>
  key === "padding"
    ? { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) }
    : {
        top: px(cs.borderTopWidth),
        right: px(cs.borderRightWidth),
        bottom: px(cs.borderBottomWidth),
        left: px(cs.borderLeftWidth),
      };
const zero = (): Sides => ({ top: 0, right: 0, bottom: 0, left: 0 });
const clips = (value: string): boolean => value !== "" && value !== "visible";

/**
 * Layout size in CSS px. offsetWidth/offsetHeight ignore transforms but round to whole pixels, so they are
 * used only when the drawn size differs from them by a pixel or more (a scale or a rotation); otherwise the
 * drawn size is the exact one ("287.5", not "288").
 */
function layoutSize(node: Element, r: DOMRect): { w: number; h: number } {
  if (!(node instanceof HTMLElement)) return { w: r.width, h: r.height };
  const w = node.offsetWidth;
  const h = node.offsetHeight;
  return { w: Math.abs(r.width - w) < 1 ? r.width : w, h: Math.abs(r.height - h) < 1 ? r.height : h };
}

/** `box` cut to `limit`, or null when less than 1 × 1 of it is left. */
function cut(box: Box, limit: Box | null): Box | null {
  if (!limit) return box;
  const x = Math.max(box.x, limit.x);
  const y = Math.max(box.y, limit.y);
  const w = Math.min(box.x + box.w, limit.x + limit.w) - x;
  const h = Math.min(box.y + box.h, limit.y + limit.h) - y;
  return w >= 1 && h >= 1 ? { x, y, w, h } : null;
}

const empty = (tag: string, rootPx: number, contents: boolean): Measurement => ({
  kind: "none",
  contents,
  tag,
  w: 0,
  h: 0,
  sizeW: 0,
  sizeH: 0,
  scaleX: 1,
  scaleY: 1,
  padding: zero(),
  border: zero(),
  layout: "",
  rowGap: 0,
  columnGap: 0,
  lines: 1,
  parts: [],
  moreParts: 0,
  marked: [],
  watched: [],
  rootPx,
});

/** Reads the element's size, padding, layout, children and marked descendants as the browser laid them out. */
export function measure(el: Element, depth: 0 | 1): Measurement {
  const rect = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const rootPx = px(getComputedStyle(document.documentElement).fontSize) || 16;
  const tag = el.tagName.toLowerCase();
  if (cs.display === "contents") return empty(tag, rootPx, true);
  if (cs.display === "none" || rect.width < 1 || rect.height < 1) return empty(tag, rootPx, false);

  const { w: sizeW, h: sizeH } = layoutSize(el, rect);
  const m = empty(tag, rootPx, false);
  m.w = rect.width;
  m.h = rect.height;
  m.sizeW = sizeW;
  m.sizeH = sizeH;
  m.scaleX = sizeW > 0 ? rect.width / sizeW : 1;
  m.scaleY = sizeH > 0 ? rect.height / sizeH : 1;

  // When the element clips its own content (a scroller), children scrolled out of it are drawn only as far as they show.
  let limit: Box | null = null;
  if (el instanceof SVGElement) {
    m.kind = "svg";
  } else if (cs.display === "inline") {
    m.kind = "inline";
    m.lines = el.getClientRects().length;
  } else {
    m.kind = "box";
    m.padding = sides(cs, "padding");
    m.border = sides(cs, "border");
    if (cs.display.endsWith("flex")) m.layout = `flex ${cs.flexDirection.startsWith("column") ? "column" : "row"}`;
    else if (cs.display.endsWith("grid")) {
      const cols = trackCount(cs.gridTemplateColumns);
      const rows = trackCount(cs.gridTemplateRows);
      m.layout = cols && rows ? `grid ${cols} × ${rows}` : "grid";
    }
    m.rowGap = cs.rowGap === "normal" ? 0 : px(cs.rowGap);
    m.columnGap = cs.columnGap === "normal" ? 0 : px(cs.columnGap);
    if (clips(cs.overflowX) || clips(cs.overflowY)) {
      const b = m.border;
      limit = {
        x: b.left * m.scaleX,
        y: b.top * m.scaleY,
        w: rect.width - (b.left + b.right) * m.scaleX,
        h: rect.height - (b.top + b.bottom) * m.scaleY,
      };
    }
    if (depth === 1) {
      for (let child = el.firstElementChild; child; child = child.nextElementSibling) {
        const ccs = getComputedStyle(child);
        if (
          ccs.display === "none" ||
          ccs.display === "contents" ||
          ccs.position === "absolute" ||
          ccs.position === "fixed"
        )
          continue;
        const r = child.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const box = cut({ x: r.left - rect.left, y: r.top - rect.top, w: r.width, h: r.height }, limit);
        if (!box) continue; // scrolled out of sight
        if (m.parts.length >= MAX_PARTS) {
          m.moreParts++;
          continue;
        }
        m.parts.push(box);
        m.watched.push(child);
      }
    }
  }

  const marked = el.querySelectorAll("[data-anwyn-measure]");
  for (let k = 0; k < marked.length && m.marked.length < MAX_MARKED; k++) {
    const node = marked[k];
    const r = node.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const box = cut({ x: r.left - rect.left, y: r.top - rect.top, w: r.width, h: r.height }, limit);
    if (!box) continue;
    const size = layoutSize(node, r);
    m.marked.push({ box, name: (node.getAttribute("data-anwyn-measure") ?? "").trim(), w: size.w, h: size.h });
    m.watched.push(node);
  }
  return m;
}

/** The ancestors that clip the element, nearest first (scroll containers, overflow: hidden, contain: paint). */
export function clippers(el: Element): Element[] {
  const out: Element[] = [];
  // Fixed boxes escape their ancestors' overflow. (A transformed ancestor would clip them again: not handled.)
  if (getComputedStyle(el).position === "fixed") return out;
  let node = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const cs = getComputedStyle(node);
    if (clips(cs.overflowX) || clips(cs.overflowY) || /paint|strict|content/.test(cs.contain)) out.push(node);
    if (cs.position === "fixed") break;
    node = node.parentElement;
  }
  return out;
}
