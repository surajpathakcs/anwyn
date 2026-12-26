import { memo, useEffect, useRef, useState, type ReactElement } from "react";
import { createLoop, type Loop } from "../internal/loop";
import { prefersReducedMotion, useReducedMotion } from "../internal/media";
import { pace, ready, words } from "../internal/flow";

// Memoised, so words already on screen are left alone.
const Word = memo(function Word({ text }: { text: string }): ReactElement {
  return <span className="anwyn-chat-word">{text}</span>;
});

/** Text that lets itself out word by word, however unevenly it arrives. */
export function Stream({ text, done }: { text: string; done: boolean }): ReactElement {
  const list = words(text);
  const available = ready(list, done);
  const [shown, setShown] = useState(0);
  // Under reduced motion words are shown as they come, with no frames.
  const still = useReducedMotion();
  if (still && shown !== available) setShown(available);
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
    if (still) state.current.shown = available;
    else if (state.current.shown < available) loop.current?.wake();
  }, [available, still]);

  return (
    <>
      {list.slice(0, shown).map((word, i) => (
        <Word key={i} text={word} />
      ))}
    </>
  );
}
