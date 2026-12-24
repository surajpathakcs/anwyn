// Whether a message is open, moving or gone, and who is told when.
import { useRef, useState, type RefObject } from "react";
import { focusBack } from "../internal/focus-back";
import { useHydrated } from "../internal/hydrated";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { createFold, type Fold } from "./fold";
import { besides } from "./focus";

/** How long the app has to close it before it opens again. */
const PATIENCE = 600;

/**
 * Whether the page has shown anything yet. Without a page from the server, a message there from the start is drawn like
 * one that comes later; but nobody has seen the page without it, so it hasn't come.
 */
const seen = (): boolean =>
  typeof PerformanceObserver === "undefined" ||
  !PerformanceObserver.supportedEntryTypes.includes("paint") ||
  performance.getEntriesByName("first-contentful-paint").length > 0;

interface Options {
  open: boolean | undefined;
  defaultOpen: boolean;
  /** Closed on an earlier visit: not shown at all. */
  before: boolean;
  onClosed: () => void;
}

export function useOpen(root: RefObject<HTMLDivElement | null>, { open, defaultOpen, before, onClosed }: Options) {
  const hydrated = useHydrated();
  const [own, setOwn] = useState(defaultOpen);
  const wanted = (open ?? own) && !before;
  const [gone, setGone] = useState(!wanted);
  // One in the server's page, or in the first thing the page shows, has always been there. Any other has just come.
  const [appeared, setAppeared] = useState(() => hydrated && seen());
  if (wanted && gone) {
    setGone(false);
    setAppeared(true);
  }
  if (before && !gone) setGone(true);

  const fold = useRef<Fold>(null);
  const last = useRef(appeared ? false : wanted);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useLatest(onClosed);

  /** Shuts it, taking the focus out first. */
  const shut = (pointed: boolean): Promise<boolean> => {
    const el = root.current;
    if (!el) return Promise.resolve(false);
    fold.current ??= createFold(el);
    if (el.contains(document.activeElement)) focusBack(besides(el), pointed);
    return fold.current.shut();
  };

  useIsoLayoutEffect(() => {
    if (last.current === wanted) {
      if (wanted && root.current) (fold.current ??= createFold(root.current)).drawn();
      return;
    }
    last.current = wanted;
    clearTimeout(timer.current);
    if (wanted) {
      if (root.current) (fold.current ??= createFold(root.current)).open();
      return;
    }
    if (before) return;
    void shut(false).then((done) => {
      if (done) setGone(true);
    });
  });
  // Hidden: nothing needs to hold it shut now.
  useIsoLayoutEffect(() => {
    if (gone) fold.current?.rest();
  }, [gone]);
  useIsoLayoutEffect(
    () => () => {
      clearTimeout(timer.current);
      fold.current?.left();
    },
    [],
  );

  /** The close button: it closes first and tells the app after, which may take it out of the page at once. */
  const close = (pointed: boolean): void => {
    void shut(pointed).then((done) => {
      if (!done || !root.current) return;
      setOwn(false);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (last.current && root.current) fold.current?.open();
      }, PATIENCE);
      // Last: if this takes it out of the page there and then, the timer goes with it.
      latest.current();
    });
  };

  return { gone, appeared, close };
}
