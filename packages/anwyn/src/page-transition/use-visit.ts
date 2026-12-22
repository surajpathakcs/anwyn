// Runs one visit from the click to the new page at rest.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Visit } from "./link";
import { canSnapshot, snapshot } from "./snapshot";
import type { PageTransitionKind } from "./types";

/** How long a cover waits for a slow page before lifting anyway. */
const COVER_PATIENCE = 8000;

export interface Covering {
  kind: "cover" | "scribble";
  phase: "in" | "out";
}

const settled = (el: Element | null): Promise<unknown> =>
  Promise.allSettled((el?.getAnimations({ subtree: true }) ?? []).map((animation) => animation.finished));

export function useVisit(path: string, navigate: (href: string) => void, cover: RefObject<HTMLElement | null>) {
  const [covering, setCovering] = useState<Covering | null>(null);
  const arrive = useRef<(() => void) | null>(null);
  const go = useLatest(navigate);
  const mounted = useRef(true);
  const gone = useCallback(() => !mounted.current, []);

  // The new page is in the document, not yet painted.
  useIsoLayoutEffect(() => {
    arrive.current?.();
    arrive.current = null;
  }, [path]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const visit = useCallback(
    async ({ href, link }: Visit, kind: PageTransitionKind): Promise<void> => {
      const covers = kind === "cover" || kind === "scribble";
      if (prefersReducedMotion() || (!covers && !canSnapshot())) {
        go.current(href);
        return;
      }
      const arrived = new Promise<void>((resolve) => {
        arrive.current = resolve;
      });
      if (!covers) {
        snapshot(kind, link, () => go.current(href), arrived);
        return;
      }
      flushSync(() => setCovering({ kind, phase: "in" }));
      await settled(cover.current);
      if (gone()) return;
      go.current(href);
      let late = 0;
      await Promise.race([arrived, new Promise((resolve) => (late = window.setTimeout(resolve, COVER_PATIENCE)))]);
      clearTimeout(late);
      if (gone()) return;
      flushSync(() => setCovering({ kind, phase: "out" }));
      await settled(cover.current);
      if (!gone()) setCovering(null);
    },
    [cover, go, gone],
  );

  return { covering, visit };
}
