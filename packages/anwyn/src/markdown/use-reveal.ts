import { useEffect, useRef, useState } from "react";
import { advance, pace, settled } from "../internal/flow";
import { createLoop, type Loop } from "../internal/loop";
import { prefersReducedMotion, useReducedMotion } from "../internal/media";

/** Letters to a word, near enough to tell how far behind it is. */
const WORD = 6;

/** How much of the text to show: it's let out word by word, however unevenly it arrives. */
export function useReveal(text: string, streaming: boolean): { shown: string; moving: boolean } {
  const ready = settled(text, !streaming);
  const still = useReducedMotion();
  const [own, setAt] = useState(streaming ? 0 : text.length);
  // Text that was never streamed is all there at once. So is any under reduced motion.
  const [flows, setFlows] = useState(streaming);
  if (streaming && !flows) setFlows(true);
  const at = still || !flows ? ready : Math.min(own, ready);
  const state = useRef({ text, ready, at, carry: 0 });
  const loop = useRef<Loop | null>(null);

  useEffect(() => {
    const made = createLoop({
      step: (dt) => {
        const now = state.current;
        const next = pace(Math.ceil((now.ready - now.at) / WORD), dt, now.carry);
        now.carry = next.carry;
        if (next.count > 0) {
          now.at = Math.min(now.ready, advance(now.text, now.at, next.count));
          setAt(now.at);
        }
        return now.at < now.ready;
      },
    });
    loop.current = made;
    if (state.current.at < state.current.ready && !prefersReducedMotion()) made.wake();
    return () => made.dispose();
  }, []);

  useEffect(() => {
    const now = state.current;
    now.text = text;
    now.ready = ready;
    now.at = still || !flows ? ready : Math.min(now.at, ready);
    if (now.at < ready) loop.current?.wake();
  }, [text, ready, still, flows]);

  return { shown: text.slice(0, at), moving: streaming || at < text.length };
}
