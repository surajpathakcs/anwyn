"use client";

import { useEffect, useRef, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { observeInView } from "../internal/in-view";
import { createLoop, type Loop } from "../internal/loop";
import { useReducedMotion, type Theme } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { subscribeScrollFrame } from "../internal/scroll";
import { PACKET_CENTRE, brightness, cast, darkness, folding, lum, opening, trigger, type Fold } from "./fold";

export interface LetterProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What's written in the letter. Any content; it sets the letter's height. Always read in full by screen readers. */
  children: ReactNode;
  /** Up to two characters pressed into the wax (initials). "" leaves the wax plain; false leaves the letter unsealed. Default "". */
  seal?: string | false;
  /** Whether the letter is open. Give it to control the letter yourself (with `onOpenChange`). */
  open?: boolean;
  /** Whether it starts open when you don't control it. Default false. */
  defaultOpen?: boolean;
  /** Called when the letter wants to open or fold: when it scrolls into place, scrolls back away, or focus moves into it. */
  onOpenChange?: (open: boolean) => void;
  /** Whether it folds itself up again when you scroll back up past it. Default true. */
  refold?: boolean;
  /** Which palette the paper and wax use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
}

type Phase = "folded" | "opening" | "open" | "folding";

/** The elements whose style the fold writes while it moves. */
interface Parts {
  topShade: (HTMLElement | undefined)[];
  topGlint: (HTMLElement | undefined)[];
  bottomShade: (HTMLElement | undefined)[];
  bottomGlint: (HTMLElement | undefined)[];
  castTop: HTMLElement | null;
  castBottom: HTMLElement | null;
}

const round = (x: number): number => Math.round(x * 1000) / 1000;
const all = (root: HTMLElement, selector: string): (HTMLElement | undefined)[] => Array.from(root.querySelectorAll<HTMLElement>(selector));

function collect(root: HTMLElement): Parts {
  return {
    topShade: all(root, ".anwyn-letter-top .anwyn-letter-shade"),
    topGlint: all(root, ".anwyn-letter-top .anwyn-letter-glint"),
    bottomShade: all(root, ".anwyn-letter-bottom .anwyn-letter-shade"),
    bottomGlint: all(root, ".anwyn-letter-bottom .anwyn-letter-glint"),
    castTop: root.querySelector<HTMLElement>(".anwyn-letter-cast-top"),
    castBottom: root.querySelector<HTMLElement>(".anwyn-letter-cast-bottom"),
  };
}

/**
 * Writes the fold to the page: thirteen style writes. Exception to CONVENTIONS 11.5: CSS needs strings,
 * so the template strings are allocated here; nothing else is, and this runs only while a fold moves.
 * Element order in each list is [face, back].
 */
function paint(root: HTMLElement, parts: Parts, f: Fold): void {
  root.style.setProperty("--anwyn-letter-top", `${round(f.top)}deg`);
  root.style.setProperty("--anwyn-letter-bottom", `${round(f.bottom)}deg`);
  root.style.setProperty("--anwyn-letter-crack", `${round(f.crack)}`);
  for (let side = 0; side < 2; side++) {
    const back = side === 1;
    const tl = lum(f.top, 1, back);
    const bl = lum(f.bottom, -1, back);
    const ts = parts.topShade[side];
    const tg = parts.topGlint[side];
    const bs = parts.bottomShade[side];
    const bg = parts.bottomGlint[side];
    if (ts) ts.style.opacity = `${round(0.45 * darkness(tl))}`;
    if (tg) tg.style.opacity = `${round(0.35 * brightness(tl))}`;
    if (bs) bs.style.opacity = `${round(0.45 * darkness(bl))}`;
    if (bg) bg.style.opacity = `${round(0.35 * brightness(bl))}`;
  }
  if (parts.castTop) parts.castTop.style.opacity = `${round(0.28 * cast(f.top))}`;
  if (parts.castBottom) parts.castBottom.style.opacity = `${round(0.28 * cast(f.bottom))}`;
}

/** Removes everything `paint` wrote, so the stylesheet's state rules take over. */
function unpaint(root: HTMLElement, parts: Parts): void {
  root.style.removeProperty("--anwyn-letter-top");
  root.style.removeProperty("--anwyn-letter-bottom");
  root.style.removeProperty("--anwyn-letter-crack");
  for (const list of [parts.topShade, parts.topGlint, parts.bottomShade, parts.bottomGlint]) {
    for (const el of list) if (el) el.style.opacity = "";
  }
  if (parts.castTop) parts.castTop.style.opacity = "";
  if (parts.castBottom) parts.castBottom.style.opacity = "";
}

/** Your words in a letter folded in three and sealed with wax. It opens as it scrolls into view. */
export function Letter({
  children,
  seal = "",
  open,
  defaultOpen = false,
  onOpenChange,
  refold = true,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: LetterProps) {
  const still = useReducedMotion();
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const wantOpen = open ?? internalOpen;
  const startsOpen = open ?? defaultOpen;
  const [phase, setPhase] = useState<Phase>(startsOpen ? "open" : "folded");
  const [cracked, setCracked] = useState(startsOpen);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(ref, rootRef);
  const wantRef = useLatest(wantOpen);
  const openProp = useLatest(open);
  const refoldRef = useLatest(refold);
  const onChangeRef = useLatest(onOpenChange);

  // Where the fold is, which way it is heading, and the current run. All outlive effect re-runs (StrictMode).
  const fold = useRef<Fold>(startsOpen ? { top: 0, bottom: 0, crack: 1 } : { top: 180, bottom: 180, crack: 0 });
  const from = useRef<Fold>({ top: 180, bottom: 180, crack: 0 });
  const heading = useRef(startsOpen);
  const run = useRef<{ mode: "opening" | "folding" | null; t: number }>({ mode: null, t: 0 });
  const snap = useRef(false);
  const loopRef = useRef<Loop | null>(null);
  const partsRef = useRef<Parts | null>(null);

  const request = (next: boolean): void => {
    if (openProp.current === undefined) setInternalOpen(next);
    onChangeRef.current?.(next);
  };
  const requestRef = useLatest(request);

  // The loop: advances the current run, paints it, and settles into folded or open at the end.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const parts = collect(root);
    partsRef.current = parts;
    const current: Fold = { top: 0, bottom: 0, crack: 0 };
    const step = (dt: number): boolean => {
      const r = run.current;
      if (!r.mode) return false;
      r.t += dt * 1000;
      const moving = r.mode === "opening" ? opening(r.t, from.current, current) : folding(r.t, from.current, current);
      fold.current.top = current.top;
      fold.current.bottom = current.bottom;
      fold.current.crack = current.crack;
      if (moving) {
        paint(root, parts, current);
        return true;
      }
      const wasOpening = r.mode === "opening";
      r.mode = null;
      unpaint(root, parts);
      if (wasOpening) {
        fold.current = { top: 0, bottom: 0, crack: 1 };
        setCracked(true);
        setPhase("open");
      } else {
        fold.current = { top: 180, bottom: 180, crack: current.crack };
        if (current.crack > 0) setCracked(true);
        setPhase("folded");
      }
      return false;
    };
    const loop = createLoop({ step, target: root });
    loopRef.current = loop;
    if (run.current.mode) loop.wake();
    return () => {
      loop.dispose();
      loopRef.current = null;
      unpaint(root, parts);
    };
  }, []);

  // Motion: when the target changes, start the other choreography from where the fold is now.
  useEffect(() => {
    const root = rootRef.current;
    const parts = partsRef.current;
    if (still) {
      run.current.mode = null;
      fold.current = { top: 0, bottom: 0, crack: 1 };
      heading.current = true;
      if (root && parts) unpaint(root, parts);
      return;
    }
    if (heading.current === wantOpen) return;
    heading.current = wantOpen;
    const r = run.current;
    if (snap.current && wantOpen) {
      snap.current = false;
      r.mode = null;
      fold.current = { top: 0, bottom: 0, crack: 1 };
      if (root && parts) unpaint(root, parts);
      setCracked(true);
      setPhase("open");
      return;
    }
    snap.current = false;
    from.current = { ...fold.current };
    r.mode = wantOpen ? "opening" : "folding";
    r.t = 0;
    setPhase(wantOpen ? "opening" : "folding");
    loopRef.current?.wake();
  }, [wantOpen, still]);

  // Triggers: scrolling into place opens it, scrolling back away folds it, focus moving in opens it.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || still) return;
    let unsubscribe: (() => void) | null = null;
    let first = true;
    const check = (): void => {
      const rect = root.getBoundingClientRect();
      const want = wantRef.current;
      const next = trigger(rect.top, rect.height, window.innerHeight, want, refoldRef.current);
      const wasFirst = first;
      first = false;
      if (next === null || next === want) return;
      // Reloaded below the letter: it is already open, so open it without the show.
      if (wasFirst && next && rect.top + rect.height * PACKET_CENTRE < 0) snap.current = true;
      requestRef.current(next);
    };
    const stopView = observeInView(
      root,
      (inView) => {
        if (inView && !unsubscribe) unsubscribe = subscribeScrollFrame(check);
        else if (!inView && unsubscribe) {
          unsubscribe();
          unsubscribe = null;
        }
      },
      { rootMargin: "50% 0px" },
    );
    const onFocusIn = (): void => {
      if (!wantRef.current) requestRef.current(true);
    };
    root.addEventListener("focusin", onFocusIn);
    return () => {
      stopView();
      unsubscribe?.();
      root.removeEventListener("focusin", onFocusIn);
    };
  }, [still, wantRef, refoldRef, requestRef]);

  // Dev warning for a letter whose thirds come out taller than they are wide.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const width = sheet.offsetWidth;
      if (width > 0 && sheet.offsetHeight / 2.88 > 1.5 * width) {
        warnOnce(
          "letter-tall",
          "Letter: the content is very tall for a letter, so the folded packet will be taller than it is wide. Consider a shorter letter or a wider one.",
        );
        ro.disconnect();
      }
    });
    ro.observe(sheet);
    return () => ro.disconnect();
  }, []);

  const mark = seal === false ? "" : Array.from(seal).slice(0, 2).join("");
  const state = still ? "still" : phase;

  const flap = (name: "top" | "bottom") => (
    <div className={cx("anwyn-letter-flap", `anwyn-letter-${name}`)} aria-hidden="true" inert>
      <div className="anwyn-letter-face">
        <div className="anwyn-letter-copy">{children}</div>
        <span className="anwyn-letter-shade" />
        <span className="anwyn-letter-glint" />
      </div>
      <div className="anwyn-letter-back">
        {seal === false ? null : (
          <span className={cx("anwyn-letter-wax", name === "top" ? "anwyn-letter-wax-upper" : "anwyn-letter-wax-lower")}>
            {mark ? <span className="anwyn-letter-mark">{mark}</span> : null}
          </span>
        )}
        <span className="anwyn-letter-shade" />
        <span className="anwyn-letter-glint" />
      </div>
    </div>
  );

  return (
    <div
      {...rest}
      ref={mergedRef}
      className={cx("anwyn-letter", className)}
      style={style}
      data-anwyn-theme={theme}
      data-anwyn-state={state}
      data-anwyn-cracked={cracked ? "" : undefined}
    >
      <div className="anwyn-letter-stage">
        <div className="anwyn-letter-mid" aria-hidden="true">
          <span className="anwyn-letter-cast anwyn-letter-cast-top" />
          <span className="anwyn-letter-cast anwyn-letter-cast-bottom" />
        </div>
        <div ref={sheetRef} className="anwyn-letter-sheet" tabIndex={-1}>
          {children}
        </div>
        {flap("bottom")}
        {flap("top")}
      </div>
    </div>
  );
}
