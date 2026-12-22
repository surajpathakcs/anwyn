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
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { Drawing } from "./drawing";
import type { AnatomyProps } from "./types";
import { useDrawing } from "./use-drawing";
import { usePhase } from "./use-phase";
import { useVisibility } from "./use-visibility";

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

const noop = (): void => {};
const subscribeNever = (): (() => void) => noop;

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
  const mounted = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  const nodeRef = useRef<Element | null>(null);
  const attach = useCallback((el: Element | null) => {
    nodeRef.current = el;
    setTarget(el);
  }, []);
  const ref = useMergedRefs<Element>(childRef, attach);
  const validRef = useLatest(child !== null);

  // Mount: a child with nothing to measure gets one warning.
  useEffect(() => {
    if (!validRef.current) {
      warnOnce(
        "anatomy-child",
        "Anatomy needs exactly one element as its child (not text, a list or a fragment), so it has nothing to measure.",
      );
    } else if (!(nodeRef.current instanceof Element)) {
      warnOnce(
        "anatomy-ref",
        "Anatomy couldn't reach an element: its child didn't attach the ref. Pass a DOM element, or a component that passes `ref` to its root element.",
      );
    }
  }, [validRef]);

  const { visible, inView } = useVisibility(target, mode, open, onOpenChange);
  const { phase, plan, setPlan } = usePhase(visible, still, mode, inView);
  const { anchorRef, clipRef, svgRef } = useDrawing({
    target,
    visible,
    level,
    units,
    note,
    name,
    phase,
    plan,
    setPlan,
  });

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
                  <svg
                    ref={svgRef}
                    className="anwyn-an-svg"
                    width={Math.max(1, plan.w)}
                    height={Math.max(1, plan.h)}
                    focusable="false"
                  >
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
