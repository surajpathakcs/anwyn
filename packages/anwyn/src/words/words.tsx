import { useRef, type ElementType, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { isJoined, partsOf } from "./letters";
import type { WordsProps } from "./types";
import { useWords } from "./use-words";

/** A word that changes as print, weather or a hand would change it. */
export function Words({
  children,
  effect = "flip",
  every = 2.6,
  when = "view",
  loop = false,
  mark = "under",
  as = "span",
  label,
  theme = "auto",
  ref,
  className,
  ...rest
}: WordsProps): ReactElement {
  const words = typeof children === "string" ? [children] : children;
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);
  // A board is as long as its longest word, and shows blanks after the short ones.
  const cells = Math.max(0, ...words.map((word) => (isJoined(word) ? 1 : partsOf(word).length)));
  const { word, resting } = useWords(
    { root, box, now, layer },
    { words, effect, every: Number.isFinite(every) ? Math.max(0.2, every) : 2.6, when, loop, mark, cells },
  );

  const Tag: ElementType = as;
  return (
    <Tag
      {...rest}
      ref={merged}
      className={cx("anwyn-words", className)}
      data-anwyn-effect={effect}
      data-anwyn-theme={theme}
      data-anwyn-resting={resting ? "" : undefined}
    >
      <span className="anwyn-words-said" style={srOnly}>
        {label ?? words.join(", ")}
      </span>
      <span ref={box} className="anwyn-words-box" aria-hidden="true">
        {/* Another effect has another way of standing still, so it begins anew. */}
        <span key={effect === "flip" ? "cells" : "text"} ref={now} className="anwyn-words-now">
          {effect === "flip" ? <Cells word={word} count={cells} /> : word}
        </span>
        <span ref={layer} className="anwyn-words-layer" />
      </span>
    </Tag>
  );
}

function Cells({ word, count }: { word: string; count: number }): ReactElement[] {
  const letters = partsOf(word);
  return Array.from({ length: Math.max(count, letters.length) }, (_, i) => (
    <span key={i} className="anwyn-words-cell">
      {letters[i] ?? "\u00a0"}
    </span>
  ));
}
