import { memo, useEffect, useRef, useState, type ReactElement } from "react";
import { createLoop, type Loop } from "../internal/loop";
import { prefersReducedMotion, useReducedMotion } from "../internal/media";
import { pace, ready, words } from "../internal/flow";

// Memoised, so words already on screen are left alone.
const Word = memo(function Word({ text }: { text: string }): ReactElement {
  return <span className="anwyn-chat-word">{text}</span>;
});

/** Text that lets itself out word by word, however unevenly it arrives. `wait` is there until the first one. */
export function Stream({ text, done, wait }: { text: string; done: boolean; wait: ReactElement }): ReactElement {
  const list = words(text);
  const available = ready(list, done);
  const [shown, setShown] = useState(0);
  // Under reduced motion words are shown as they come, with no frames.
  const still = useReducedMotion();
  if (still && shown !== available) setShown(available);
  // Asked again: it starts over.
  else if (shown > list.length) setShown(list.length);
  const state = useRef({ shown: 0, available, carry: 0 });
  const loop = useRef<Loop | null>(null);

  useEffect(() => {
    const made = createLoop({
      step: (dt) => {
        const at = state.current;
        const next = pace(at.available - at.shown, dt, at.carry);
        at.carry = next.carry;
        if (next.count > 0) {
          at.shown += next.count;
          setShown(at.shown);
        }
        return at.shown < at.available;
      },
    });
    loop.current = made;
    if (!prefersReducedMotion()) made.wake();
    return () => {
      made.dispose();
    };
  }, []);

  useEffect(() => {
    state.current.available = available;
    state.current.shown = still ? available : Math.min(state.current.shown, list.length);
    if (!still && state.current.shown < available) loop.current?.wake();
  }, [available, still, list.length]);

  // Until there is a whole word to show: an empty line would drop the conversation for a moment.
  if (shown === 0 && (!done || list.length > 0)) return wait;
  return (
    <>
      {list.slice(0, shown).map((word, i) => (
        <Word key={i} text={word} />
      ))}
    </>
  );
}
