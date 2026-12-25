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
    const sizes = new ResizeObserver(() => setScrolls(el.scrollHeight - el.clientHeight > 1));
    const watch = (): void => {
      for (const it of [el, ...el.children]) sizes.observe(it);
    };
    watch();
    // What's in it may come later.
    const come = new MutationObserver(watch);
    come.observe(el, { childList: true });
    return () => {
      sizes.disconnect();
      come.disconnect();
    };
  }, [ref, on]);
  return on && scrolls;
}

/** What is scrolled to see `el`: the nearest thing around it that can be, or the page. */
function scrollerOf(el: Element): Element {
  for (let at = el.parentElement; at && at !== document.body; at = at.parentElement)
    if (at.scrollHeight - at.clientHeight > 1 && /auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  return document.scrollingElement ?? document.documentElement;
}

/** Moves `inside` on as the page, or what `frame` scrolls in, takes it through the view. */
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
        const around = scrollerOf(el);
        const isPage = around === document.scrollingElement;
        const view = isPage ? window.innerHeight : around.clientHeight;
        const from = isPage ? 0 : around.getBoundingClientRect().top;
        share = shareAt({
          top: top - from,
          height,
          view,
          scrolled: around.scrollTop,
          most: around.scrollHeight - view,
        });
      },
      () => {
        const it = inside.current;
        // Where a key has taken the focus stays in view until it leaves.
        if (!it || it.querySelector(":focus-visible")) return;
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
