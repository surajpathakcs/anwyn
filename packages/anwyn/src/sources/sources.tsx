import { useMemo, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect } from "../internal/ref";
import { AroundContext } from "./context";
import { createStore } from "./store";
import type { Source, SourceLabels, SourcesProps } from "./types";

const words: Required<SourceLabels> = {
  cite: (numbers, titles) => `${titles.length === 1 ? "Source" : "Sources"} ${numbers}: ${titles.join("; ")}`,
  missing: "Source not found",
  previous: "Previous source",
  next: "Next source",
  place: (at, count) => `${at} of ${count}`,
  list: "Sources",
};

/** Holds a text and what it stands on. Put `Cite` inside the text, and `SourceList` after it. */
export function Sources({ items, labels, theme = "auto", className, children, ...rest }: SourcesProps): ReactElement {
  const [store] = useState(createStore);
  const byId = useMemo(() => {
    const map = new Map<string, Source>();
    // Of two with the same id the first one stays, so nothing changes under the reader.
    for (const item of items) if (!map.has(item.id)) map.set(item.id, item);
    return map;
  }, [items]);
  const around = useMemo(() => ({ store, byId, labels: { ...words, ...labels } }), [store, byId, labels]);
  // After everything in it has come into the page.
  useIsoLayoutEffect(store.settle);

  return (
    <div {...rest} className={cx("anwyn-sources", className)} data-anwyn-theme={theme}>
      <AroundContext value={around}>{children}</AroundContext>
    </div>
  );
}
