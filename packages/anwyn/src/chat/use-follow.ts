import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { follows } from "./follow";
import type { ChatMessage } from "./types";

const none: ReadonlySet<string> = new Set();

export interface Follow {
  scroller: RefObject<HTMLDivElement | null>;
  content: RefObject<HTMLDivElement | null>;
  away: boolean;
  toEnd: () => void;
}

const glide: KeyframeAnimationOptions = { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" };

/** How far something is from its place while it glides there. */
const offset = (el: Element): number => {
  const { transform } = getComputedStyle(el);
  return transform === "none" || transform === "" ? 0 : new DOMMatrixReadOnly(transform).m42;
};

/** Keeps the end in view while the reader is there. What is added lifts the rest, and a sent message, into place. */
export function useFollow(messages: readonly ChatMessage[]): Follow {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastTop = useRef(0);
  // Where the last message was, and how big the view, so that a move can start from there.
  const spot = useRef<{ el: HTMLElement; top: number; view: string } | null>(null);
  const moves = useRef(new WeakMap<Element, Animation>());
  const [away, setAway] = useState(false);
  const [first] = useState(() => new Set(messages.map((m) => m.id)));
  const seen = useRef(new Set(first));

  /** Goes to the end if that is where the reader is, and glides everything in view from where it was. */
  const settle = useCallback((sent: ReadonlySet<string>): void => {
    const box = scroller.current;
    const inner = content.current;
    if (!box || !inner) return;
    if (stick.current) box.scrollTop = box.scrollHeight;
    const list = [...inner.querySelectorAll<HTMLElement>(":scope > .anwyn-chat-message")];
    const top = (el: HTMLElement): number => el.offsetTop - box.offsetTop - box.scrollTop;
    const view = `${String(box.clientWidth)} ${String(box.clientHeight)}`;
    const was = spot.current;
    const last = list.at(-1);
    spot.current = last ? { el: last, top: top(last), view } : null;
    // A view that changes size takes its words with it.
    const moved = was?.el.isConnected && was.view === view && stick.current ? was.top - top(was.el) : 0;
    if ((moved === 0 && sent.size === 0) || prefersReducedMotion() || !("animate" in box)) return;
    const tall = box.clientHeight;
    const by = Math.max(-tall, Math.min(tall, moved));
    for (let i = list.length - 1; i >= 0; i--) {
      const el = list[i];
      const at = top(el);
      // The rest are above the view, before and after.
      if (at + el.offsetHeight + Math.max(0, by) + tall < 0) break;
      const from = sent.has(el.dataset.id ?? "") ? Math.max(by, tall - at) : by + offset(el);
      if (from === 0) continue;
      moves.current.get(el)?.cancel();
      moves.current.set(el, el.animate([{ transform: `translateY(${String(from)}px)` }, { transform: "none" }], glide));
    }
  }, []);

  useEffect(() => {
    const box = scroller.current;
    const inner = content.current;
    if (!box || !inner) return;
    const read = (): void => {
      const top = box.scrollTop;
      const distance = box.scrollHeight - top - box.clientHeight;
      stick.current = follows(stick.current, top, lastTop.current, distance);
      lastTop.current = top;
      if (spot.current) spot.current.top = spot.current.el.offsetTop - box.offsetTop - top;
      const gone = stick.current || distance <= 1;
      const button = box.parentElement?.querySelector(":scope > .anwyn-chat-end");
      // The button is about to go from under the keyboard.
      if (gone && button && button === document.activeElement) box.focus({ preventScroll: true });
      setAway(!gone);
    };
    const keep = (): void => {
      settle(none);
      read();
    };
    box.addEventListener("scroll", read, { passive: true });
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(keep);
    watch?.observe(box);
    watch?.observe(inner);
    keep();
    return () => {
      box.removeEventListener("scroll", read);
      watch?.disconnect();
    };
  }, [settle]);

  useLayoutEffect(() => {
    const sent = messages.filter((m) => !seen.current.has(m.id) && m.from === "me");
    for (const m of messages) seen.current.add(m.id);
    // Sending always brings the reader back to the end.
    if (sent.length > 0) stick.current = true;
    settle(new Set(sent.map((m) => m.id)));
  }, [messages, settle]);

  const toEnd = (): void => {
    const box = scroller.current;
    if (!box) return;
    stick.current = true;
    setAway(false);
    // The button is about to go: keep the keyboard in the conversation.
    box.focus({ preventScroll: true });
    box.scrollTo({ top: box.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return { scroller, content, away, toEnd };
}
