"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import type { LetterProps } from "./types";
import { useFold } from "./use-fold";
import { useTriggers } from "./use-triggers";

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
  const { rootRef, snapRef, phase, cracked } = useFold(wantOpen, startsOpen, still);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(ref, rootRef);
  const openProp = useLatest(open);
  const onChangeRef = useLatest(onOpenChange);

  const request = (next: boolean): void => {
    if (openProp.current === undefined) setInternalOpen(next);
    onChangeRef.current?.(next);
  };
  useTriggers({ rootRef, snapRef, still, wantOpen, refold, request });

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
          <span
            className={cx("anwyn-letter-wax", name === "top" ? "anwyn-letter-wax-upper" : "anwyn-letter-wax-lower")}
          >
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
