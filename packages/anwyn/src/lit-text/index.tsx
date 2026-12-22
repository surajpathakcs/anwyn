"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes, type ReactElement, type ReactNode, type Ref } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { observeInView } from "../internal/in-view";
import { type Theme, useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { subscribeScrollFrame } from "../internal/scroll";
import { progress } from "./progress";
import { split } from "./split";

/** Elements LitText can render as. */
export type LitTextTag = "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "blockquote";

export interface LitTextProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The text. Strings, numbers and ordinary elements (links, <em>, <strong>, <br>...) inside it keep working; each word lights on its own. */
  children: ReactNode;
  /** Which element to render. Default "p". */
  as?: LitTextTag;
  /** Ref to the rendered element. */
  ref?: Ref<HTMLElement>;
  /** Where on the screen the first word starts to light, as a fraction of the viewport height from the top. Default 0.85. */
  start?: number;
  /** Where on the screen the text's last line finishes lighting, as a fraction of the viewport height from the top. Default 0.45. */
  end?: number;
  /** How many words are part-lit at once (the softness of the edge), 1 to 12. Default 3. */
  spread?: number;
  /** Once fully lit, stay lit (don't dim again on the way back). Default false. */
  once?: boolean;
  /** Which palette the dimmed words use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
}

type State = "idle" | "live" | "done";

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const noop = (): void => {};

/** Text that lights up word by word as it scrolls past, and dims again when you scroll back. */
export function LitText({
  children,
  as = "p",
  ref,
  start: startProp = 0.85,
  end: endProp = 0.45,
  spread: spreadProp = 3,
  once = false,
  theme = "auto",
  className,
  style,
  ...rest
}: LitTextProps): ReactElement {
  let start = clamp(Number.isFinite(startProp) ? startProp : 0.85, -1, 2);
  let end = clamp(Number.isFinite(endProp) ? endProp : 0.45, -1, 2);
  if (start <= end) {
    if (start < end) {
      warnOnce("lit-range", "LitText: start should be lower on the screen than end (a bigger number); swapped them.");
      [start, end] = [end, start];
    } else {
      end = start - 0.1;
    }
  }
  const spread = clamp(Math.round(Number.isFinite(spreadProp) ? spreadProp : 3), 1, 12);

  const still = useReducedMotion();
  const [state, setState] = useState<State>("idle");
  const own = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, own);

  const counter = { n: 0 };
  const content = split(children, counter);
  const n = counter.n;

  useEffect(() => {
    const el = own.current;
    if (still || n === 0 || !el) return;
    setState((s) => (s === "done" ? "idle" : s));
    let lastP = -1;
    let nextP = 0;
    let finished = false;
    let unsubscribe = noop;
    let stopObserving = noop;

    const finish = (): void => {
      finished = true;
      unsubscribe();
      unsubscribe = noop;
      stopObserving();
      stopObserving = noop;
    };
    const write = (p: number): void => {
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      // A CSS variable needs a string (exception to CONVENTIONS 11.5).
      el.style.setProperty("--anwyn-lit-p", p.toFixed(4));
      setState((s) => (s === "idle" ? "live" : s));
      if (once && p >= 1) {
        setState("done");
        finish();
      }
    };
    const measure = (): void => {
      const rect = el.getBoundingClientRect();
      nextP = progress(rect.top, rect.height, window.innerHeight, start, end);
    };
    const apply = (): void => write(nextP);

    stopObserving = observeInView(
      el,
      (inView) => {
        if (finished) return;
        if (inView) {
          if (unsubscribe === noop) unsubscribe = subscribeScrollFrame(measure, apply);
          return;
        }
        unsubscribe();
        unsubscribe = noop;
        write(el.getBoundingClientRect().bottom < 0 ? 1 : 0);
      },
      { rootMargin: "25% 0px" },
    );
    return () => {
      finished = true;
      unsubscribe();
      stopObserving();
      el.style.removeProperty("--anwyn-lit-p");
    };
  }, [still, start, end, once, n]);

  const Tag: ElementType = as;
  return (
    <Tag
      {...rest}
      ref={merged}
      className={cx("anwyn-lit", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={still ? "still" : state}
      style={{ "--anwyn-lit-n": n, "--anwyn-lit-spread": spread, ...style } as CSSProperties}
    >
      {content}
    </Tag>
  );
}
