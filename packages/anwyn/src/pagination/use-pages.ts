// Which page it's on, which one is on its way, and going back when that one fails.
import { useRef, useState } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { hold } from "./pages";
import type { PaginationLabels, PaginationProps } from "./types";

interface Pages {
  /** The page marked now: the one on its way, if there is one. */
  shown: number;
  busy: boolean;
  /** For screen readers. */
  said: string;
  go: (page: number) => void;
}

interface Coming {
  to: number;
  /** What `page` may be while this is on its way: where it was, and every page asked for since. Any other is news. */
  known: readonly (number | undefined)[];
}

/** What the last press came to: a page that failed, or a change from the page it was on. */
type Outcome = { failed: number } | { from: number };

export function usePages(
  { page, defaultPage = 1, onPageChange }: Pick<PaginationProps, "page" | "defaultPage" | "onPageChange">,
  pages: number,
  labels: PaginationLabels,
): Pages {
  const [own, setOwn] = useState(defaultPage);
  const [asking, setAsking] = useState<Coming | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // Pressed quickly, only the last one asked for is marked. But the last that loaded is where a failure goes back to.
  const asked = useRef(0);
  const loaded = useRef(0);

  // A new page from outside wins over one on its way.
  const overtaken = asking !== null && page !== undefined && !asking.known.includes(page);
  const coming = overtaken ? null : asking;
  const settled = hold(page ?? own, pages);
  const shown = coming ? hold(coming.to, pages) : settled;
  useIsoLayoutEffect(() => {
    if (!overtaken) return;
    asked.current++;
    setAsking(null);
  }, [overtaken]);

  const go = (to: number): void => {
    if (to === shown) return;
    const turn = ++asked.current;
    const answer = onPageChange?.(to);
    if (!(answer instanceof Object && "then" in answer)) {
      loaded.current = turn;
      setOwn(to);
      setAsking(null);
      setOutcome({ from: settled });
      return;
    }
    setAsking({ to, known: [...(coming?.known ?? [page]), to] });
    setOutcome(null);
    answer.then(
      () => {
        if (turn > loaded.current) {
          loaded.current = turn;
          setOwn(to);
        }
        if (turn < asked.current) return;
        setAsking(null);
        setOutcome({ from: settled });
      },
      () => {
        if (turn < asked.current) return;
        setAsking(null);
        setOutcome({ failed: to });
      },
    );
  };

  // Of the page that shows, not the one asked for: whoever keeps `page` may have refused it, or not be there yet.
  let said = "";
  if (outcome && !coming) {
    if ("failed" in outcome) said = labels.failed(outcome.failed);
    else if (shown !== outcome.from) said = labels.now(shown, pages);
  }
  return { shown, busy: coming !== null, said, go };
}
