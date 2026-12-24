import { useRef, type ReactElement, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { createRoller, type Roller } from "./roller";

/** Words, or a number, that roll when they change. A number that shrinks rolls down. */
export function Roll({ id, value, children }: { id?: string; value?: number; children: ReactNode }): ReactElement {
  const box = useRef<HTMLSpanElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const was = useRef<HTMLSpanElement>(null);
  const roller = useRef<Roller>(null);
  const last = useRef(value);

  useIsoLayoutEffect(() => {
    if (!box.current || !now.current || !was.current) return;
    const made = createRoller(box.current, now.current, was.current);
    roller.current = made;
    return () => made.dispose();
  }, []);
  // After every render: only the page itself knows whether what it says has changed.
  useIsoLayoutEffect(() => {
    roller.current?.drawn(value !== undefined && last.current !== undefined && value < last.current ? -1 : 1);
    last.current = value;
  });

  return (
    <span ref={box} className="anwyn-badge-roll" data-anwyn-count={value === undefined ? undefined : ""}>
      <span ref={now} id={id} className="anwyn-badge-words">
        {children}
      </span>
      <span ref={was} className="anwyn-badge-was" aria-hidden="true" />
    </span>
  );
}
