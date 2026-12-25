import { useEffect, useRef, useState, type ReactElement, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { brief, rowsOf } from "./data";
import type { TraceWords, TraceProps } from "./types";

/** A press that was on its way when the question changed doesn't answer the new one (ms). */
const HOLD = 400;
/** After this long without an answer, the buttons work again (ms). */
const SLOW = 8000;

type Stage = "open" | "sending" | "slow" | "sent" | "lost";

/** All of what it was given, to tell one question from another. */
function whole(input: unknown): string {
  const seen = JSON.stringify([brief(input), rowsOf(input)]);
  try {
    // Also what is too long to be shown in full.
    return seen + JSON.stringify(input);
  } catch {
    return seen; // circles, big numbers
  }
}

interface AskProps {
  id: string;
  /** The step's title, which the buttons are about. */
  titleId: string;
  input: unknown;
  labels: TraceWords;
  onDecide: NonNullable<TraceProps["onDecide"]>;
  /** Where the focus goes when the buttons have gone. */
  line: RefObject<HTMLElement | null>;
}

/** Allow or don't. It says "Allowed" only once the app has taken the answer. */
export function Ask({ id, titleId, input, labels, onDecide, line }: AskProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("open");
  const [allow, setAllow] = useState(true);
  /** Goes up when another thing is asked, or this one is answered. */
  const round = useRef(0);
  const tries = useRef(0);
  const choice = useRef(true);
  const asked = useRef<string>(undefined);
  const since = useRef(-Infinity);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // An answer belongs to exactly what was shown.
  useIsoLayoutEffect(() => {
    const now = JSON.stringify([document.getElementById(titleId)?.textContent, whole(input)]);
    const before = asked.current;
    asked.current = now;
    if (before === undefined || before === now) return;
    round.current += 1;
    since.current = performance.now();
    clearTimeout(timer.current);
    setStage("open");
  });

  useIsoLayoutEffect(() => {
    const el = root.current;
    const back = line.current;
    // Runs while the buttons are still in the page, so a focus on them isn't lost yet.
    return () => {
      if (el?.contains(document.activeElement)) back?.focus({ preventScroll: true });
    };
  }, [line]);

  const decide = async (next: boolean): Promise<void> => {
    if (stage === "sending" || performance.now() - since.current < HOLD) return;
    const mine = round.current;
    const nth = ++tries.current;
    choice.current = next;
    setAllow(next);
    setStage("sending");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStage("slow"), SLOW);
    try {
      await onDecide(id, next);
    } catch {
      if (mine !== round.current || nth !== tries.current) return;
      clearTimeout(timer.current);
      setStage("lost");
      return;
    }
    // A late yes to a try that was given up counts only if they haven't changed their mind.
    if (mine !== round.current || next !== choice.current) return;
    round.current += 1;
    clearTimeout(timer.current);
    if (root.current?.contains(document.activeElement)) line.current?.focus({ preventScroll: true });
    setStage("sent");
  };

  const button = (which: boolean): ReactElement => (
    <button
      type="button"
      aria-describedby={titleId}
      aria-disabled={stage === "sending" || undefined}
      data-anwyn-main={which ? "" : undefined}
      data-anwyn-chosen={stage === "sending" && which === allow ? "" : undefined}
      onClick={() => void decide(which)}
    >
      {which ? labels.allow : labels.refuse}
    </button>
  );
  return (
    <div ref={root} className="anwyn-trace-ask">
      {stage === "sent" ? (
        <span className="anwyn-trace-answer">{allow ? labels.allowed : labels.refused}</span>
      ) : (
        <>
          {button(true)}
          {button(false)}
        </>
      )}
      <span className="anwyn-trace-lost" role="alert">
        {stage === "lost" ? labels.lost : stage === "slow" ? labels.slow : null}
      </span>
    </div>
  );
}
