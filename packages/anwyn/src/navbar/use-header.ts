// What the header learns from the page. Written straight to its attributes, so scrolling renders nothing.
import { useEffect, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { subscribeScrollFrame } from "../internal/scroll";
import { travel, type Travel } from "./geometry";

function scroller(el: Element): Element | null {
  for (let at = el.parentElement; at && at !== document.body; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY) && at !== document.documentElement) return at;
  }
  return null;
}

export function useHeader(
  header: RefObject<HTMLElement | null>,
  sentinel: RefObject<HTMLElement | null>,
  hideOnScroll: boolean,
): void {
  useEffect(() => {
    const el = header.current;
    const mark = sentinel.current;
    if (!el || !mark) return;
    return observeInView(mark, (atTop) => el.toggleAttribute("data-anwyn-scrolled", !atTop));
  }, [header, sentinel]);

  useEffect(() => {
    const el = header.current;
    if (!el || !hideOnScroll) return;
    const box = scroller(el);
    let last: Travel = { at: box ? box.scrollTop : window.scrollY, hidden: false };
    const stop = subscribeScrollFrame(() => {
      last = travel(last, box ? box.scrollTop : window.scrollY, el.offsetHeight);
      el.toggleAttribute("data-anwyn-hidden", last.hidden);
    });
    return () => {
      stop();
      el.removeAttribute("data-anwyn-hidden");
    };
  }, [header, hideOnScroll]);

  // A focus moved by script after a mouse press shouldn't draw a ring.
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const press = (): void => {
      el.setAttribute("data-anwyn-pointed", "");
    };
    const key = (): void => {
      el.removeAttribute("data-anwyn-pointed");
    };
    el.addEventListener("pointerdown", press, true);
    document.addEventListener("keydown", key, true);
    return () => {
      el.removeEventListener("pointerdown", press, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [header]);
}
