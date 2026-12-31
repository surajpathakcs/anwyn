import type { ReactElement, RefObject } from "react";
import { srOnly } from "../internal/sr-only";
import { readable, type Book } from "./answers";
import type { Question, QuestionsLabels } from "./types";

interface SummaryProps {
  items: readonly Question[];
  book: Book;
  labels: Required<QuestionsLabels>;
  heading: RefObject<HTMLParagraphElement | null>;
  isSent: boolean;
  isBusy: boolean;
  onVisit: (index: number) => void;
}

/** Every answer on a line, and each line leads back to its question. */
export function Summary({ items, book, labels, heading, isSent, isBusy, onVisit }: SummaryProps): ReactElement {
  return (
    <div className="anwyn-questions-ask">
      <p ref={heading} tabIndex={-1} className="anwyn-questions-title">
        {isSent ? labels.sent : labels.summary}
      </p>
      <ul role="list" className="anwyn-questions-summary">
        {items.map((item, i) => {
          const answer = readable(book, item);
          const inside = (
            <>
              <span className="anwyn-questions-more">{item.title}</span>
              <span className={answer.length === 0 ? "anwyn-questions-more" : undefined}>
                {answer.length === 0 ? labels.none : answer.join(", ")}
              </span>
            </>
          );
          return (
            <li key={item.id}>
              {isSent ? (
                <div>{inside}</div>
              ) : (
                <button type="button" aria-disabled={isBusy || undefined} onClick={() => onVisit(i)}>
                  {inside}
                  <span style={srOnly}>. {labels.change}</span>
                  <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
                    <path d="M10.75 3.25 12.75 5.25 5.5 12.5 3 13 3.5 10.5Z" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
