import type { ReactElement, ReactNode } from "react";
import type { BoardColumn, BoardWords } from "./types";

interface ColumnProps {
  column: BoardColumn<unknown>;
  titleId: string;
  words: Required<BoardWords>;
  empty: ReactNode;
  onAdd?: (column: string) => void;
  /** The card being written here, in Add's place. */
  writer: ReactNode;
  children: ReactNode;
}

export function Column({ column, titleId, words, empty, onAdd, writer, children }: ColumnProps): ReactElement {
  const count = column.cards.length;
  const { limit } = column;
  return (
    <section
      className="anwyn-board-column"
      aria-labelledby={titleId}
      data-limit={limit}
      data-anwyn-full={(limit !== undefined && count > limit) || undefined}
    >
      <header className="anwyn-board-head">
        <h3 id={titleId} className="anwyn-board-title">
          {column.title}
        </h3>
        <span className="anwyn-board-count" role="img" aria-label={words.countName(count, limit)}>
          {words.count(count, limit)}
        </span>
      </header>
      <ul className="anwyn-board-list" data-column={column.id} aria-labelledby={titleId}>
        {children}
        {count === 0 && !writer ? <li className="anwyn-board-empty">{empty}</li> : null}
        {writer}
      </ul>
      {onAdd && !writer ? (
        <button
          type="button"
          className="anwyn-board-add"
          aria-label={words.addTo(column.title)}
          onClick={() => onAdd(column.id)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 3.5v9M3.5 8h9" />
          </svg>
          {words.add}
        </button>
      ) : null}
    </section>
  );
}
