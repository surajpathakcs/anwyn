import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useLatest, useMergedRefs } from "../internal/ref";
import { createSwipe, type Swipe } from "./engine";
import type { Side } from "./rest";
import { Actions } from "./side";
import type { SwipeRowAction, SwipeRowProps } from "./types";

const NONE: readonly SwipeRowAction[] = [];

/** One row of a list, with actions beneath it that a sideways swipe uncovers. */
export function SwipeRow({
  children,
  start = NONE,
  end = NONE,
  full = true,
  theme = "auto",
  labels,
  className,
  ref,
  ...rest
}: SwipeRowProps): ReactElement {
  const id = useDomId("anwyn-swipe");
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const front = useRef<HTMLDivElement>(null);
  const startSide = useRef<HTMLDivElement>(null);
  const endSide = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const swipe = useRef<Swipe>(null);
  const toFocus = useRef(false);
  const [open, setOpen] = useState<Side | null>(null);
  const latest = useLatest({ start, end, full });

  useEffect(() => {
    if (!root.current || !front.current) return;
    const engine = createSwipe(
      {
        root: root.current,
        front: front.current,
        sides: { start: startSide.current, end: endSide.current },
        more: () => more.current,
      },
      {
        full: () => latest.current.full,
        onOpen: setOpen,
        run: (side) => (side === "start" ? latest.current.start[0]?.onSelect() : latest.current.end.at(-1)?.onSelect()),
      },
    );
    swipe.current = engine;
    return () => engine.dispose();
  }, [latest]);

  // The start actions come before the row, so Tab can't get to them from the button: take the focus there.
  useEffect(() => {
    if (open !== "start" || !toFocus.current) return;
    toFocus.current = false;
    startSide.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [open]);

  const usual: Side = end.length > 0 ? "end" : "start";

  const show = (side: Side): void => {
    toFocus.current = side === "start";
    swipe.current?.open(side);
  };
  const press = (event: KeyboardEvent<HTMLButtonElement>): void => {
    event.currentTarget.removeAttribute("data-anwyn-pointed");
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const side: Side = (event.key === "ArrowRight") !== rtl ? "start" : "end";
    if ((side === "start" ? start : end).length === 0) return;
    event.preventDefault();
    show(side);
  };
  const choose = (action: SwipeRowAction): void => {
    swipe.current?.close();
    void action.onSelect();
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-swipe", className)}
      data-anwyn-theme={theme}
      data-anwyn-state="closed"
    >
      <div className="anwyn-swipe-clip">
        <Actions
          ref={startSide}
          side="start"
          id={`${id}-start`}
          actions={start}
          open={open === "start"}
          onChoose={choose}
        />
        <div ref={front} className="anwyn-swipe-front">
          {children}
          {start.length + end.length === 0 ? null : (
            <button
              ref={more}
              type="button"
              className="anwyn-swipe-more"
              aria-label={labels?.more ?? "More actions"}
              aria-expanded={open !== null}
              aria-controls={`${id}-${open ?? usual}`}
              onPointerDown={(event) => event.currentTarget.setAttribute("data-anwyn-pointed", "")}
              onKeyDown={press}
              onClick={() => (open ? swipe.current?.close() : show(usual))}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h.01M8 8h.01M13 8h.01" />
              </svg>
            </button>
          )}
        </div>
        <Actions ref={endSide} side="end" id={`${id}-end`} actions={end} open={open === "end"} onChoose={choose} />
      </div>
    </div>
  );
}
