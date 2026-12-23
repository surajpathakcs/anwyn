import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { follows } from "./follow";
import type { ChatMessage } from "./types";

export interface Follow {
  scroller: RefObject<HTMLDivElement | null>;
  content: RefObject<HTMLDivElement | null>;
  away: boolean;
  toEnd: () => void;
}

/** Keeps the end in view while the reader is there, and lifts a sent message into its place. */
export function useFollow(messages: readonly ChatMessage[]): Follow {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastTop = useRef(0);
  const [away, setAway] = useState(false);
  const [first] = useState(() => new Set(messages.map((m) => m.id)));
  const seen = useRef(new Set(first));

  useEffect(() => {
    const box = scroller.current;
    const inner = content.current;
    if (!box || !inner) return;
    const read = (): void => {
      const top = box.scrollTop;
      const distance = box.scrollHeight - top - box.clientHeight;
      stick.current = follows(stick.current, top, lastTop.current, distance);
      lastTop.current = top;
      const gone = stick.current || distance <= 1;
      const button = box.parentElement?.querySelector(":scope > .anwyn-chat-end");
      // The button is about to go from under the keyboard.
      if (gone && button && button === document.activeElement) box.focus({ preventScroll: true });
      setAway(!gone);
    };
    const keep = (): void => {
      if (stick.current) box.scrollTop = box.scrollHeight;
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
  }, []);

  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const sent = messages.filter((m) => !seen.current.has(m.id) && m.from === "me");
    for (const m of messages) seen.current.add(m.id);
    // Sending always brings the reader back to the end.
    if (sent.length > 0) stick.current = true;
    if (stick.current) box.scrollTop = box.scrollHeight;
    if (sent.length === 0 || prefersReducedMotion()) return;
    for (const el of box.querySelectorAll<HTMLElement>(".anwyn-chat-message")) {
      if (!sent.some((m) => m.id === el.dataset.id) || !("animate" in el)) continue;
      const rise = box.getBoundingClientRect().bottom - el.getBoundingClientRect().top;
      el.animate([{ transform: `translateY(${String(Math.max(0, rise))}px)` }, { transform: "none" }], {
        duration: 420,
        easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
      });
    }
  }, [messages]);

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
