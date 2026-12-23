import { useRef, type ReactElement } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { partsOf } from "./parts";

const ROLL: KeyframeAnimationOptions = { duration: 320, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" };

/** A digit that rolls one line up when the count grows and one line down when it shrinks. */
function Digit({ value, up }: { value: string; up: boolean }): ReactElement {
  const now = useRef<HTMLSpanElement>(null);
  const old = useRef<HTMLSpanElement>(null);
  const last = useRef(value);

  useIsoLayoutEffect(() => {
    const was = last.current;
    last.current = value;
    if (was === value || !now.current || !old.current || prefersReducedMotion()) return;
    old.current.textContent = was;
    const line = up ? 100 : -100;
    now.current.animate({ translate: [`0 ${line}%`, "0 0"] }, ROLL);
    old.current.animate({ translate: ["0 0", `0 ${-line}%`], opacity: [1, 0] }, ROLL);
  }, [value, up]);

  return (
    <span className="anwyn-selection-digit">
      <span ref={now}>{value}</span>
      <span ref={old} />
    </span>
  );
}

/** The count as it is seen. Screen readers have their own. */
export function Count({ text, up }: { text: string; up: boolean }): ReactElement {
  return (
    <span className="anwyn-selection-count" data-side="start" aria-hidden="true">
      {partsOf(text).map((part) =>
        part.digit ? <Digit key={part.id} value={part.text} up={up} /> : <span key={part.id}>{part.text}</span>,
      )}
    </span>
  );
}
