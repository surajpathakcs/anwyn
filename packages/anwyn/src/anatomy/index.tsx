"use client";

import {
  Fragment,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { readCssNumber } from "../internal/colour";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { observeInView } from "../internal/in-view";
import { useReducedMotion, type Theme } from "../internal/media";
import { useIsoLayoutEffect, useLatest, useMergedRefs } from "../internal/ref";
import { subscribeScrollFrame } from "../internal/scroll";
import { Drawing } from "./drawing";
import { clippers, measure, type Measurement } from "./measure";
import { plan as makePlan, type Flips, type Plan } from "./plan";
import { watchMove } from "./track";

/*
 * Exception to CONVENTIONS §4.2: Anatomy has no element of its own in the page, so its props don't extend an
 * element's props. `className` and `style` go to the drawing's root (the overlay); there are no rest props and
 * no `ref` (the wrapped element keeps its own `ref`, merged with ours).
 * Exception to CONVENTIONS §4.9: `open` / `onOpenChange` without `defaultOpen`; `show="always"` is the
 * uncontrolled "starts open".
 * Exception to CONVENTIONS §11.5: while shown, each scroll frame writes up to four strings (two `translate(...)`
 * transforms, a width and a height), only when the values changed. CSS needs strings.
 * No `touch` prop (CONVENTIONS §4.7): Anatomy has no gesture and never sets `touch-action`.
 */

export interface AnatomyProps {
  /**
   * The one element to measure. Anatomy attaches a ref to it and renders nothing around it, so your
   * layout and your selectors are untouched. It must be a DOM element, or a component that passes
   * `ref` on to its root element.
   */
  children: ReactElement;
  /**
   * When the drawing shows. "hover": while the pointer is over the element or keyboard focus is inside it.
   * "always": whenever the element is on screen. Default "hover".
   */
  show?: "hover" | "always";
  /** Whether the drawing shows. Give it to control the drawing yourself (with `onOpenChange`); `show` then only decides when `onOpenChange` is called. */
  open?: boolean;
  /** Called when hovering or focusing asks to show (true) or hide (false) the drawing. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How much to draw. 0: the element only (size, padding, handles). 1: also the outlines of its child
   * elements and the gaps between them. Descendants marked with `data-anwyn-measure` are always drawn. Default 1.
   */
  depth?: 0 | 1;
  /** Units for the numbers. "px": CSS pixels. "rem": CSS pixels divided by the root font size. Default "px". */
  unit?: "px" | "rem";
  /** The name at the start of the note line. Default: the element's tag name, such as "button". */
  name?: string;
  /** Whether to write the note line under the element (name, size, padding, layout, gap, unit). Default true. */
  note?: boolean;
  /** Which palette the drawing uses. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Class names for the drawing's root. Use it to set `--anwyn-an-*` variables. */
  className?: string;
  /** Inline style for the drawing's root. Use it to set `--anwyn-an-*` variables. */
  style?: CSSProperties;
  /**
   * Where the drawing is mounted. Default `document.body`. Pass the dialog or popover element when the
   * measured element is inside a modal `<dialog>` or a popover, which sit above the rest of the page.
   */
  container?: Element | null;
}

type Phase = "hidden" | "drawing" | "shown" | "leaving" | "still";

const HIDE_MS = 150; // pointer grace after leaving
const LINGER_MS = 2000; // a touch keeps it shown this long after lifting
const DRAW_MS = 900; // drawing → shown
const LEAVE_MS = 180; // leaving → removed

const noop = (): void => {};
const subscribeNever = (): (() => void) => noop;

/** The phase after `visible` or `still` changed. */
function nextPhase(p: Phase, visible: boolean, still: boolean, mode: "hover" | "always", drawn: boolean, inView: boolean): Phase {
  if (visible) {
    if (still) return "still";
    // Hover mode draws itself in on every show; "always" draws in the first time, then just reappears.
    if (p === "shown" || p === "leaving" || p === "still" || (mode === "always" && drawn)) return "shown";
    return "drawing";
  }
  if (p === "hidden") return "hidden";
  return still || !inView ? "hidden" : "leaving"; // reduced motion, or it left the screen: no fade
}

const focusVisible = (node: EventTarget | null): boolean => {
  try {
    return node instanceof Element && node.matches(":focus-visible");
  } catch {
    return true; // a browser without :focus-visible: any focus counts
  }
};

/** Draws an element's real measurements over it: size, padding, the gaps between its children, and corner handles. */
export function Anatomy({
  children,
  show = "hover",
  open,
  onOpenChange,
  depth = 1,
  unit = "px",
  name,
  note = true,
  theme = "auto",
  className,
  style,
  container,
}: AnatomyProps): ReactElement {
  const mode = show === "always" ? "always" : "hover";
  const level = depth === 0 ? 0 : 1;
  const units = unit === "rem" ? "rem" : "px";

  const node: ReactNode = children;
  const child = isValidElement<{ ref?: Ref<Element> }>(node) && node.type !== Fragment ? node : null;
  const childRef = child ? child.props.ref : undefined;

  const uid = useDomId("anwyn-an");
  const still = useReducedMotion();
  const [target, setTarget] = useState<Element | null>(null);
  // False on the server and on the first client render while hydrating, so both render only the child.
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [phase, setPhase] = useState<Phase>("hidden");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [seen, setSeen] = useState({ visible: false, still: false });

  const nodeRef = useRef<Element | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const applyRef = useRef<() => void>(noop);
  const attach = useCallback((el: Element | null) => {
    nodeRef.current = el;
    setTarget(el);
  }, []);
  const ref = useMergedRefs<Element>(childRef, attach);

  const wantShown = open ?? (mode === "always" || hovered);
  const visible = wantShown && inView && target !== null;

  // The phase follows `visible` and `still`. Adjusted while rendering (not in an effect), from state only.
  if (seen.visible !== visible || seen.still !== still) {
    setSeen({ visible, still });
    const next = nextPhase(phase, visible, still, mode, drawn, inView);
    if (next !== phase) setPhase(next);
    if (next === "hidden") setPlan(null);
    if (visible && !drawn) setDrawn(true);
  }

  const openRef = useLatest(open);
  const onOpenChangeRef = useLatest(onOpenChange);
  const validRef = useLatest(child !== null);

  // 1. Mount: a child with nothing to measure gets one warning.
  useEffect(() => {
    if (!validRef.current) {
      warnOnce("anatomy-child", "Anatomy needs exactly one element as its child (not text, a list or a fragment), so it has nothing to measure.");
    } else if (!(nodeRef.current instanceof Element)) {
      warnOnce(
        "anatomy-ref",
        "Anatomy couldn't reach an element: its child didn't attach the ref. Pass a DOM element, or a component that passes `ref` to its root element.",
      );
    }
  }, [validRef]);

  // 2. Hover and focus (hover mode only). No handler ever stops an event or prevents its default.
  useEffect(() => {
    if (!target || mode !== "hover") return;
    let pointerIn = false;
    let focusIn = false;
    let last = false;
    let timer = 0;
    const apply = (): void => {
      const next = pointerIn || focusIn;
      if (next === last) return;
      last = next;
      if (openRef.current === undefined) setHovered(next); // uncontrolled
      onOpenChangeRef.current?.(next); // both
    };
    const later = (ms: number, fn: () => void): void => {
      clearTimeout(timer);
      timer = window.setTimeout(fn, ms);
    };
    const enter = (): void => {
      clearTimeout(timer);
      pointerIn = true;
      apply();
    };
    const leaveLater = (ms: number): void =>
      later(ms, () => {
        pointerIn = false;
        apply();
      });
    const touch = (event: Event): boolean => "pointerType" in event && event.pointerType === "touch";
    const ac = new window.AbortController();
    const opts = { signal: ac.signal };
    target.addEventListener("pointerenter", (e) => !touch(e) && enter(), opts);
    target.addEventListener("pointerleave", (e) => !touch(e) && leaveLater(HIDE_MS), opts);
    target.addEventListener("pointerdown", (e) => touch(e) && enter(), opts);
    target.addEventListener("pointerup", (e) => touch(e) && leaveLater(LINGER_MS), opts);
    target.addEventListener("pointercancel", (e) => touch(e) && leaveLater(LINGER_MS), opts);
    target.addEventListener(
      "focusin",
      (e) => {
        if (!focusVisible(e.target)) return;
        focusIn = true;
        apply();
      },
      opts,
    );
    target.addEventListener(
      "focusout",
      (e) => {
        const next = e instanceof FocusEvent ? e.relatedTarget : null;
        if (next instanceof Node && target.contains(next)) return;
        focusIn = false;
        apply();
      },
      opts,
    );
    return () => {
      ac.abort();
      clearTimeout(timer);
      if (last) setHovered(false); // harmless when controlled: `open` decides then
    };
  }, [target, mode, openRef, onOpenChangeRef]);

  // 3. In view: nothing observes a hidden element.
  useEffect(() => {
    if (!target || !wantShown) return;
    const stop = observeInView(target, setInView, { rootMargin: "100px" });
    return () => {
      stop();
      setInView(false);
    };
  }, [target, wantShown]);

  // 4. The two timers of the phases: the draw-in ends, the fade-out ends.
  useEffect(() => {
    if (phase === "drawing") {
      const timer = window.setTimeout(() => setPhase("shown"), DRAW_MS);
      return () => clearTimeout(timer);
    }
    if (phase === "leaving") {
      const timer = window.setTimeout(() => {
        setPhase("hidden");
        setPlan(null);
      }, LEAVE_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase]);

  // 5. Tracking: measure, follow, re-measure on change. Everything is released in the cleanup.
  useEffect(() => {
    const anchor = anchorRef.current;
    if (!visible || !anchor) return; // `visible` also means there is a target
    const el = target;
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
      setPlan(next);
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
      const clip = clipRef.current;
      const svg = svgRef.current;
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
        warnOnce("anatomy-contents", "Anatomy: the element has display: contents, so it has no box to measure. Put Anatomy on an element that has a box.");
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
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "data-anwyn-measure"] });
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
    applyRef.current = apply;
    requestMeasure();

    return () => {
      unsubscribe();
      move.stop();
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("scroll", requestMeasure, { capture: true });
      cancelAnimationFrame(measureRaf);
      applyRef.current = noop;
    };
  }, [target, visible, level, units, note, name]);

  // 6. A newly rendered clip and svg get their position before the browser paints (no flash at 0, 0).
  useIsoLayoutEffect(() => {
    applyRef.current();
  }, [plan, phase]);

  const host = mounted ? (container?.isConnected ? container : document.body) : null;
  const page = child ? cloneElement(child, { ref }) : node;
  return (
    <>
      {page}
      {host && child && (visible || phase !== "hidden")
        ? createPortal(
            <div
              ref={anchorRef}
              className={cx("anwyn-an", className)}
              data-anwyn-theme={theme}
              data-anwyn-state={phase === "hidden" ? undefined : phase}
              aria-hidden="true"
              style={style}
            >
              {phase !== "hidden" && plan ? (
                <div ref={clipRef} className="anwyn-an-clip">
                  <svg ref={svgRef} className="anwyn-an-svg" width={Math.max(1, plan.w)} height={Math.max(1, plan.h)} focusable="false">
                    <Drawing plan={plan} hatchId={`${uid}-hatch`} />
                  </svg>
                </div>
              ) : null}
            </div>,
            host,
          )
        : null}
    </>
  );
}
