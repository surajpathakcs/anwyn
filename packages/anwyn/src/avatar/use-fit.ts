// Keeps a row of faces within the room the page has for it.
import { useState, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { fitRow, widthOf, type Fit, type Row } from "./fit";

const px = (length: string): number => parseFloat(length) || 0;

/** Everything the row is in, as far out as something that scrolls or floats over the page. */
function around(el: Element): Element[] {
  const all: Element[] = [];
  for (let box = el.parentElement; box; box = box.parentElement) {
    all.push(box);
    const { overflowX, position } = getComputedStyle(box);
    if (overflowX !== "visible" || position === "fixed" || position === "absolute") break;
  }
  return all;
}

/** How far the row, or what stands after it in a line that can't break, is pushed out of what it's in. */
function pushedOut(el: Element, boxes: Element[]): number {
  const { left, right } = el.getBoundingClientRect();
  let out = 0;
  let inside = el;
  for (const box of boxes) {
    const style = getComputedStyle(box);
    const edges = box.getBoundingClientRect();
    let [from, to] = [left, right];
    if (style.display.endsWith("flex") && style.flexDirection.startsWith("row") && style.flexWrap === "nowrap")
      for (const other of box.children) {
        const { position, display } = getComputedStyle(other);
        if (other === inside || display === "none" || position === "absolute" || position === "fixed") continue;
        const place = other.getBoundingClientRect();
        from = Math.min(from, place.left);
        to = Math.max(to, place.right);
      }
    const first = edges.left + px(style.borderLeftWidth) + px(style.paddingLeft);
    const last = edges.right - px(style.borderRightWidth) - px(style.paddingRight);
    // One without a width of its own has no edges.
    if (last > first) out = Math.max(out, Math.max(0, first - from) + Math.max(0, to - last));
    inside = box;
  }
  return out;
}

/** The row as it can be drawn: `row` itself, until there's no room for it. */
export function useFit(root: RefObject<HTMLDivElement | null>, row: Row): Fit | undefined {
  const [fit, setFit] = useState<Fit>();
  const now = useLatest({ row, fit });

  const measure = (): void => {
    const el = root.current;
    const cell = el?.querySelector<HTMLElement>(".anwyn-avatar-place");
    if (!el || !cell || cell.offsetWidth === 0) return;
    const { row, fit } = now.current;
    const face = cell.offsetWidth;
    const overlap = px(getComputedStyle(el).getPropertyValue("--anwyn-avatar-lap"));
    const wide = widthOf(row, face, overlap);
    // One that has already given way asks for all it wants again, for as long as it takes to look.
    if (fit) el.style.setProperty("width", `${wide}px`);
    const out = pushedOut(el, around(el));
    if (fit) el.style.removeProperty("width");
    const next = out > 0.5 ? fitRow(row, wide - out, face, overlap) : undefined;
    if (next?.faces !== fit?.faces || Math.abs((next?.tight ?? 0) - (fit?.tight ?? 0)) > 0.1) setFit(next);
  };
  const latest = useLatest(measure);

  useIsoLayoutEffect(() => latest.current(), [latest, row.faces, row.more]);
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // Only their widths matter, and the page's height changes all the time.
    const widths = new Map<Element, number>();
    const watcher = new ResizeObserver((entries) => {
      let changed = false;
      for (const { target, contentRect } of entries) {
        const before = widths.get(target);
        widths.set(target, contentRect.width);
        if (before !== undefined && before !== contentRect.width) changed = true;
      }
      if (changed) latest.current();
    });
    for (const box of [el, ...around(el)]) watcher.observe(box);
    return () => watcher.disconnect();
  }, [root, latest]);

  return fit;
}
