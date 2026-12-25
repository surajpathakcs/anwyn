import { Fragment, useRef, type ElementType, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { boardOf, flapsOn, type Board } from "./board";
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
  labels,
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
  const { word, fit, resting, toggle } = useWords(
    { root, box, now, layer },
    {
      words,
      effect,
      every: Number.isFinite(every) ? Math.max(0.2, every) : 2.6,
      when,
      most: loop === true ? 3 : Math.max(1, Number(loop) || 1),
      mark,
      boardFor: (columns) => boardOf(words, columns),
    },
  );
  const own: Record<string, string> | undefined = fit
    ? { fontSize: `${String(fit.size)}em`, "--anwyn-words-cell": `${String(fit.cell)}em` }
    : undefined;

  const Tag: ElementType = as;
  return (
    <Tag
      {...rest}
      ref={merged}
      className={cx("anwyn-words", className)}
      data-anwyn-effect={effect}
      data-anwyn-mark={effect === "mark" ? mark : undefined}
      data-anwyn-theme={theme}
      data-anwyn-resting={resting ? "" : undefined}
    >
      <span className="anwyn-words-said" style={srOnly}>
        {label ?? words.join(", ")}
      </span>
      {toggle && (
        <button
          type="button"
          className="anwyn-words-pause"
          aria-label={resting ? (labels?.play ?? "Play") : (labels?.pause ?? "Pause")}
          onClick={toggle}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={resting ? "M5 3.5v9l7.5-4.5z" : "M4.5 3.5h2.5v9H4.5zM9 3.5h2.5v9H9z"} />
          </svg>
        </button>
      )}
      <span ref={box} className="anwyn-words-box" style={own} aria-hidden="true">
        {/* Another effect has another way of standing still, so it begins anew. */}
        <span key={effect === "flip" ? "cells" : "text"} ref={now} className="anwyn-words-now">
          {effect === "flip" ? <Cells word={word} board={boardOf([...words, word], fit?.columns)} /> : word}
        </span>
        <span ref={layer} className="anwyn-words-layer" />
      </span>
    </Tag>
  );
}

function Cells({ word, board }: { word: string; board: Board }): ReactElement[] {
  return flapsOn(board, word).map((flap, i) => (
    <Fragment key={i}>
      {i > 0 && i % board.columns === 0 && <br />}
      <span className="anwyn-words-cell" data-anwyn-longest={board.longest}>
        {flap.trim() ? flap : "\u00a0"}
      </span>
    </Fragment>
  ));
}
