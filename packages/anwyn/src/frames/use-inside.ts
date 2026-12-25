// What's inside a frame: whether it scrolls, moving it on with the page, and playing it only while it's seen.
import { useEffect, useState, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { subscribeScrollFrame } from "../internal/scroll";
import { shareAt } from "./source";

/** Whether there is more of it than fits. Then it needs a place in the Tab order. */
export function useScrolls(ref: RefObject<HTMLElement | null>, on: boolean): boolean {
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const watch = new ResizeObserver(() => setScrolls(el.scrollHeight - el.clientHeight > 1));
    watch.observe(el);
    for (const child of el.children) watch.observe(child);
    return () => watch.disconnect();
  }, [ref, on]);
  return on && scrolls;
}

/** Moves `inside` on as the page takes `frame` through the view. */
export function useFollow(
  frame: RefObject<HTMLElement | null>,
  inside: RefObject<HTMLElement | null>,
  on: boolean,
): void {
  useEffect(() => {
    const el = frame.current;
    if (!el || !on) return;
    let share = 0;
    return subscribeScrollFrame(
      () => {
        const { top, height } = el.getBoundingClientRect();
        const page = document.scrollingElement ?? document.documentElement;
        const view = window.innerHeight;
        share = shareAt({ top, height, view, scrolled: page.scrollTop, most: page.scrollHeight - view });
      },
      () => {
        const it = inside.current;
        if (!it) return;
        const to = share * (it.scrollHeight - it.clientHeight);
        if (Math.abs(it.scrollTop - to) > 0.4) it.scrollTop = to;
      },
    );
  }, [frame, inside, on]);
}

/** Plays while it's in view and wanted. */
export function usePlay(video: RefObject<HTMLVideoElement | null>, wanted: boolean): void {
  useEffect(() => {
    const el = video.current;
    if (!el || !wanted) return;
    const stop = observeInView(el, (seen) => {
      // Refused, as in a phone that saves its battery, it shows its first picture.
      if (seen) el.play().catch(() => undefined);
      else el.pause();
    });
    return () => {
      stop();
      el.pause();
    };
  }, [video, wanted]);
}
