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
    : { top: px(cs.borderTopWidth), right: px(cs.borderRightWidth), bottom: px(cs.borderBottomWidth), left: px(cs.borderLeftWidth) };
const zero = (): Sides => ({ top: 0, right: 0, bottom: 0, left: 0 });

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

  const html = el instanceof HTMLElement ? el : null;
  const sizeW = html ? html.offsetWidth : rect.width;
  const sizeH = html ? html.offsetHeight : rect.height;
  const m = empty(tag, rootPx, false);
  m.w = rect.width;
  m.h = rect.height;
  m.sizeW = sizeW;
  m.sizeH = sizeH;
  m.scaleX = sizeW > 0 ? rect.width / sizeW : 1;
  m.scaleY = sizeH > 0 ? rect.height / sizeH : 1;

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
    if (depth === 1) {
      for (let child = el.firstElementChild; child; child = child.nextElementSibling) {
        const ccs = getComputedStyle(child);
        if (ccs.display === "none" || ccs.display === "contents" || ccs.position === "absolute" || ccs.position === "fixed") continue;
        const r = child.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        if (m.parts.length >= MAX_PARTS) {
          m.moreParts++;
          continue;
        }
        const box: Box = { x: r.left - rect.left, y: r.top - rect.top, w: r.width, h: r.height };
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
    const isHtml = node instanceof HTMLElement;
    m.marked.push({
      box: { x: r.left - rect.left, y: r.top - rect.top, w: r.width, h: r.height },
      name: (node.getAttribute("data-anwyn-measure") ?? "").trim(),
      w: isHtml ? node.offsetWidth : r.width,
      h: isHtml ? node.offsetHeight : r.height,
    });
    m.watched.push(node);
  }
  return m;
}

const clips = (value: string): boolean => value !== "" && value !== "visible";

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
