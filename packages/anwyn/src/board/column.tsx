import type { ReactElement, ReactNode } from "react";
import type { BoardColumn, BoardLabels } from "./types";

interface ColumnProps {
  column: BoardColumn<unknown>;
  titleId: string;
  labels: Required<BoardLabels>;
  empty: ReactNode;
  onAdd?: (column: string) => void;
  /** The card being written here, in Add's place. */
  writer: ReactNode;
  children: ReactNode;
}

export function Column({ column, titleId, labels, empty, onAdd, writer, children }: ColumnProps): ReactElement {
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
        <span className="anwyn-board-count" role="img" aria-label={labels.countName(count, limit)}>
          {labels.count(count, limit)}
        </span>
      </header>
      <ul role="list" className="anwyn-board-list" data-column={column.id} aria-labelledby={titleId}>
        {children}
        {count === 0 && !writer ? <li className="anwyn-board-empty">{empty}</li> : null}
        {writer}
      </ul>
      {onAdd && !writer ? (
        <button
          type="button"
          className="anwyn-board-add"
          aria-label={labels.addTo(column.title)}
          onClick={() => onAdd(column.id)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 3.5v9M3.5 8h9" />
          </svg>
          {labels.add}
        </button>
      ) : null}
    </section>
  );
}
