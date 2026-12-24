// The card's contents: the words of one step, the dots and the buttons.
import type { ReactElement, RefObject } from "react";
import { srOnly } from "../internal/sr-only";
import type { TourLabels, TourStep } from "./types";

interface CardProps {
  id: string;
  step: TourStep;
  at: number;
  of: number;
  labels: TourLabels;
  body: RefObject<HTMLDivElement | null>;
  title: RefObject<HTMLHeadingElement | null>;
  move: (by: 1 | -1) => void;
  leave: () => void;
}

export function Card({ id, step, at, of, labels, body, title, move, leave }: CardProps): ReactElement {
  const press = step.press && step.target !== undefined;
  return (
    <div ref={body} className="anwyn-tour-body">
      <h2 ref={title} id={`${id}-title`} tabIndex={-1} aria-describedby={`${id}-count ${id}-text`}>
        {step.title}
      </h2>
      <div id={`${id}-text`} className="anwyn-tour-text">
        {step.children}
      </div>
      <span id={`${id}-count`} style={srOnly}>
        {labels.count(at + 1, of)}
      </span>
      <div className="anwyn-tour-foot">
        <span className="anwyn-tour-dots" aria-hidden="true">
          {Array.from({ length: of }, (_, i) => (
            <span key={i} data-on={i === at || undefined} />
          ))}
        </span>
        {at > 0 ? (
          <button type="button" className="anwyn-tour-back" onClick={() => move(-1)}>
            {labels.back}
          </button>
        ) : null}
        {press ? null : (
          <button type="button" className="anwyn-tour-next" onClick={() => move(1)}>
            {at + 1 < of ? labels.next : labels.done}
          </button>
        )}
      </div>
      {/* Last, so it comes after the ways on. */}
      <button type="button" className="anwyn-tour-close" aria-label={labels.close} onClick={leave}>
        <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}
