import { useMemo, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { Block } from "./block";
import { readBlocks } from "./blocks";
import type { Target } from "./inline";
import type { MarkdownLabels, MarkdownProps } from "./types";
import { useReveal } from "./use-reveal";
import type { Ways } from "./words";

const ENGLISH: MarkdownLabels = {
  copy: "Copy",
  copied: "Copied",
  refused: "Selected: press Ctrl or Cmd and C",
  code: "Code",
  table: "Table",
  done: "Done",
  todo: "To do",
};

/** Markdown as it should look, also while it's still being written. */
export function Markdown({
  text,
  streaming = false,
  topHeading = 3,
  images = false,
  renderCode,
  renderLink,
  labels,
  theme = "auto",
  className,
  ...rest
}: MarkdownProps): ReactElement {
  const { shown, moving } = useReveal(text, streaming);
  const { blocks, targets } = useMemo(() => readBlocks(shown, moving), [shown, moving]);
  // Both are made anew each time, and rarely differ.
  const known = JSON.stringify([...targets]);
  const words = JSON.stringify({ ...ENGLISH, ...labels });
  const top = Math.min(6, Math.max(1, Math.round(topHeading) || 3));
  const ways = useMemo<Ways>(
    () => ({
      images,
      renderCode,
      renderLink,
      top,
      says: JSON.parse(words) as MarkdownLabels,
      targets: new Map(JSON.parse(known) as [string, Target][]),
    }),
    [images, renderCode, renderLink, top, words, known],
  );
  return (
    <div {...rest} className={cx("anwyn-markdown", className)} data-anwyn-theme={theme} aria-busy={moving || undefined}>
      {blocks.map((block, i) => (
        <Block key={i} block={block} ways={ways} live={moving && i === blocks.length - 1} />
      ))}
    </div>
  );
}
