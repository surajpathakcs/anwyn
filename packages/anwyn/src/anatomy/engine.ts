// The running drawing: measures the element, follows it on screen and re-measures when it changes. No React.
import { readCssNumber } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { subscribeScrollFrame } from "../internal/scroll";
import { clippers, measure, type Measurement } from "./measure";
import { plan as makePlan, type Flips, type Plan } from "./plan";
import { watchMove } from "./track";

export interface TrackingInit {
  /** The measured element. */
  el: Element;
  /** The drawing's root. */
  anchor: HTMLElement;
  /** The clip and the svg as they are now; null until rendered. */
  getClip: () => HTMLElement | null;
  getSvg: () => SVGSVGElement | null;
  level: 0 | 1;
  units: "px" | "rem";
  note: boolean;
  name: string | undefined;
  /** A new plan to render. */
  onPlan: (plan: Plan) => void;
}

export interface Tracking {
  /** Writes the position to the clip and the svg. */
  apply: () => void;
  /** Releases everything. */
  dispose: () => void;
}

export function createTracking({
  el,
  anchor,
  getClip,
  getSvg,
  level,
  units,
  note,
  name,
  onPlan,
}: TrackingInit): Tracking {
  let measured: Measurement | null = null;
  let clipList: Element[] = [];
  let measureRaf = 0;
  let lastPlan = "";
  let fontSize = 10;
  // The position, read in the read phase and written in the write phase.
  let left = 0;
  let top = 0;
  let right = 0;
  let bottom = 0;
  let tx = 0;
  let ty = 0;
  let sx = 0;
  let sy = 0;
  let sizeChanged = false;
  let flipsDirty = false;
  const flips: Flips = { widthBelow: false, heightLeft: false, noteAbove: false };
  // What was last written, per element, so unchanged values are never written again.
  let lastClip: HTMLElement | null = null;
  let lastSvg: SVGSVGElement | null = null;
  let wCw = NaN;
  let wCh = NaN;
  let wTx = NaN;
  let wTy = NaN;
  let wSx = NaN;
  let wSy = NaN;
  const observed = new Set<Element>();

  const publish = (): void => {
    if (!measured) return;
    const next = makePlan(measured, { unit: units, fontSize, note, name: name ?? measured.tag }, flips);
    const text = JSON.stringify(next);
    if (text === lastPlan) return;
    lastPlan = text;
    onPlan(next);
  };

  const readPosition = (): void => {
    const r = el.getBoundingClientRect();
    const html = document.documentElement;
    left = 0;
    top = 0;
    right = html.clientWidth;
    bottom = html.clientHeight;
    for (const c of clipList) {
      const cr = c.getBoundingClientRect();
      const cl = cr.left + c.clientLeft;
      const ct = cr.top + c.clientTop;
      if (cl > left) left = cl;
      if (ct > top) top = ct;
      if (cl + c.clientWidth < right) right = cl + c.clientWidth;
      if (ct + c.clientHeight < bottom) bottom = ct + c.clientHeight;
    }
    const a = anchor.getBoundingClientRect(); // (0, 0) unless a transformed ancestor contains fixed boxes
    const dpr = window.devicePixelRatio || 1;
    // The clip and the svg both land on device pixels, so the hairlines stay crisp even under a clipping
    // ancestor at a fractional position. The svg's offset is taken inside the clip.
    tx = Math.round((left - a.left) * dpr) / dpr;
    ty = Math.round((top - a.top) * dpr) / dpr;
    sx = Math.round((r.left - a.left) * dpr) / dpr - tx;
    sy = Math.round((r.top - a.top) * dpr) / dpr - ty;
    const roomTop = r.top - top;
    const roomBottom = bottom - r.bottom;
    const roomLeft = r.left - left;
    const roomRight = right - r.right;
    const widthBelow = roomTop < 28 && roomBottom > roomTop;
    const heightLeft = roomRight < 28 && roomLeft > roomRight;
    const noteAbove = roomBottom < (widthBelow ? 48 : 30) && roomTop > roomBottom;
    if (widthBelow !== flips.widthBelow || heightLeft !== flips.heightLeft || noteAbove !== flips.noteAbove) {
      flips.widthBelow = widthBelow;
      flips.heightLeft = heightLeft;
      flips.noteAbove = noteAbove;
      flipsDirty = true;
    }
    sizeChanged = measured !== null && (Math.abs(r.width - measured.w) > 0.5 || Math.abs(r.height - measured.h) > 0.5);
  };

  /** Style writes only: the clip's box and transform, and the svg's origin. */
  const apply = (): void => {
    const clip = getClip();
    const svg = getSvg();
    if (!clip || !svg) return;
    if (clip !== lastClip || svg !== lastSvg) {
      lastClip = clip;
      lastSvg = svg;
      wCw = wCh = wTx = wTy = wSx = wSy = NaN;
    }
    const cw = Math.max(0, right - left);
    const ch = Math.max(0, bottom - top);
    if (cw !== wCw || ch !== wCh) {
      wCw = cw;
      wCh = ch;
      clip.style.width = `${cw}px`;
      clip.style.height = `${ch}px`;
      clip.style.visibility = cw > 0 && ch > 0 ? "" : "hidden";
    }
    if (tx !== wTx || ty !== wTy) {
      wTx = tx;
      wTy = ty;
      clip.style.transform = `translate(${tx}px, ${ty}px)`;
    }
    if (sx !== wSx || sy !== wSy) {
      wSx = sx;
      wSy = sy;
      svg.style.transform = `translate(${sx}px, ${sy}px)`;
    }
  };

  const measureNow = (): void => {
    measureRaf = 0;
    const m = measure(el, level);
    if (m.contents) {
      warnOnce(
        "anatomy-contents",
        "Anatomy: the element has display: contents, so it has no box to measure. Put Anatomy on an element that has a box.",
      );
    }
    clipList = clippers(el);
    fontSize = readCssNumber(anchor, "--anwyn-an-font-size", 10);
    measured = m;
    readPosition();
    // A plain move changes no number, so nothing re-renders: the position has to be written here.
    apply();
    flipsDirty = false;
    sizeChanged = false;
    // Observe what was measured. Only changes are (un)observed: observing again would report again, forever.
    const want = new Set<Element>([el, ...m.watched]);
    for (const old of observed) {
      if (!want.has(old)) {
        ro.unobserve(old);
        observed.delete(old);
      }
    }
    for (const next of want) {
      if (!observed.has(next)) {
        ro.observe(next);
        observed.add(next);
      }
    }
    publish();
  };
  const requestMeasure = (): void => {
    if (!measureRaf) measureRaf = requestAnimationFrame(measureNow);
  };

  const ro = new ResizeObserver(requestMeasure);
  const mo = new MutationObserver(requestMeasure);
  mo.observe(el, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style", "data-anwyn-measure"],
  });
  // The element, or something inside it, scrolled its own content: children moved relative to it.
  el.addEventListener("scroll", requestMeasure, { capture: true, passive: true });
  const move = watchMove(el, requestMeasure);

  const read = (): void => {
    move.pause();
    readPosition();
  };
  const write = (): void => {
    apply();
    if (sizeChanged) {
      sizeChanged = false;
      requestMeasure();
    } else if (flipsDirty) {
      flipsDirty = false;
      publish();
    }
  };
  const unsubscribe = subscribeScrollFrame(read, write);
  requestMeasure();

  return {
    apply,
    dispose() {
      unsubscribe();
      move.stop();
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("scroll", requestMeasure, { capture: true });
      cancelAnimationFrame(measureRaf);
    },
  };
}
