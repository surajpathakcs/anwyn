import { useRef, useState, type ReactElement, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import type { TraceWords, TraceProps } from "./types";

type Stage = "open" | "sending" | "sent" | "lost";

interface AskProps {
  id: string;
  /** The step's title, which the buttons are about. */
  titleId: string;
  labels: TraceWords;
  onDecide: TraceProps["onDecide"];
  /** Where the focus goes when the buttons have gone. */
  line: RefObject<HTMLElement | null>;
}

/** Allow or don't. It says "Allowed" only once the app has taken the answer. */
export function Ask({ id, titleId, labels, onDecide, line }: AskProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("open");
  const [allow, setAllow] = useState(true);

  useIsoLayoutEffect(() => {
    const el = root.current;
    const back = line.current;
    // Runs while the buttons are still in the page, so a focus on them isn't lost yet.
    return () => {
      if (el?.contains(document.activeElement)) back?.focus({ preventScroll: true });
    };
  }, [line]);

  const decide = async (next: boolean): Promise<void> => {
    if (stage === "sending") return;
    setAllow(next);
    setStage("sending");
    try {
      await onDecide?.(id, next);
    } catch {
      setStage("lost");
      return;
    }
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
        {stage === "lost" ? labels.lost : null}
      </span>
    </div>
  );
}
