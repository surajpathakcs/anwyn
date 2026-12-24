// Which page it's on, which one is on its way, and going back when that one fails.
import { useRef, useState } from "react";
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

export function usePages(
  { page, defaultPage = 1, onPageChange }: Pick<PaginationProps, "page" | "defaultPage" | "onPageChange">,
  pages: number,
  labels: PaginationLabels,
): Pages {
  const [own, setOwn] = useState(defaultPage);
  const [coming, setComing] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  // Pressed quickly, only the last one asked for counts.
  const asked = useRef(0);
  const shown = hold(coming ?? page ?? own, pages);

  const go = (to: number): void => {
    if (to === shown) return;
    const turn = ++asked.current;
    const answer = onPageChange?.(to);
    if (!(answer instanceof Object && "then" in answer)) {
      setOwn(to);
      setComing(null);
      setSaid(labels.now(to, pages));
      return;
    }
    setComing(to);
    setSaid("");
    answer.then(
      () => {
        if (turn < asked.current) return;
        setOwn(to);
        setComing(null);
        setSaid(labels.now(to, pages));
      },
      () => {
        if (turn < asked.current) return;
        setComing(null);
        setSaid(labels.failed(to));
      },
    );
  };

  return { shown, busy: coming !== null, said, go };
}
