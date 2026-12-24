import type { CSSProperties, ReactElement, ReactNode } from "react";

const star = (
  <svg viewBox="2.25 2 19.5 19.5">
    <path d="M12 3.4c.35 0 .67.2.83.52l2.2 4.45 4.92.72c.76.11 1.06 1.04.51 1.57l-3.55 3.47.84 4.89c.13.75-.66 1.33-1.34.97L12 17.68l-4.41 2.31c-.68.36-1.47-.22-1.34-.97l.84-4.89-3.55-3.47c-.55-.53-.25-1.46.51-1.57l4.92-.72 2.2-4.45c.16-.32.48-.52.83-.52Z" />
  </svg>
);

interface StarProps {
  /** Counted from 0. */
  index: number;
  mark?: ReactElement;
  /** The pointer is on it. */
  near?: boolean;
  children?: ReactNode;
}

/** An outline with the same shape filled in over it, as far as the row says. */
export function Star({ index, mark = star, near = false, children }: StarProps): ReactElement {
  return (
    <span
      className="anwyn-rating-star"
      style={{ "--i": index } as CSSProperties}
      data-anwyn-near={near ? "" : undefined}
    >
      <span className="anwyn-rating-mark" aria-hidden="true">
        <span className="anwyn-rating-empty">{mark}</span>
        <span className="anwyn-rating-full">{mark}</span>
      </span>
      {children}
    </span>
  );
}

/** All the words lie in one place, so the row is as wide as the longest and never moves. */
export function Words({ words, shown }: { words: readonly string[] | undefined; shown: number }): ReactElement | null {
  if (!words?.length) return null;
  return (
    <span className="anwyn-rating-words" aria-hidden="true">
      {words.map((word, i) => (
        <span key={i} data-anwyn-shown={i === shown ? "" : undefined}>
          {word}
        </span>
      ))}
    </span>
  );
}

/** How far the stars are filled. */
export const filledTo = (value: number | null): CSSProperties => ({ "--anwyn-rating-at": value ?? 0 }) as CSSProperties;
