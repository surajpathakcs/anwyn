import type { ReactElement, ReactNode } from "react";
import { Check } from "./check";
import type { TableColumn, TableSort } from "./types";

interface ToolsProps<Row> {
  title: ReactNode;
  columns: readonly TableColumn<Row>[];
  sort: TableSort | null;
  onSort: (sort: TableSort | null) => void;
  /** What "select all" shows and does; null when rows can't be chosen. */
  choice: { all: boolean; some: boolean; onToggle: () => void } | null;
}

/** What the headers do, for the narrow form that has none: under its title, one line to choose all and to sort. */
export function Tools<Row>({ title, columns, sort, onSort, choice }: ToolsProps<Row>): ReactElement | null {
  const sortable = columns.filter((column) => column.sortable);
  if (!choice && sortable.length === 0) return null;
  return (
    <div className="anwyn-table-tools">
      {/* The caption is in the table, below this line. This is its double for the eye. */}
      <p aria-hidden="true">{title}</p>
      {choice ? (
        <label className="anwyn-table-all" data-anwyn-all="">
          <Check checked={choice.all} mixed={!choice.all && choice.some} onClick={choice.onToggle} />
          <span>Select all</span>
        </label>
      ) : null}
      {sortable.length > 0 ? (
        <div className="anwyn-table-order" data-sorted={sort ? "" : undefined}>
          <select
            aria-label="Sort by"
            value={sort?.column ?? ""}
            onChange={(event) => {
              const column = event.target.value;
              onSort(column ? { column, direction: "asc" } : null);
            }}
          >
            <option value="">Sort by</option>
            {sortable.map((column) => (
              <option key={column.id} value={column.id}>
                {column.header}
              </option>
            ))}
          </select>
          {sort ? (
            <button
              type="button"
              aria-label={sort.direction === "asc" ? "Ascending" : "Descending"}
              onClick={() => onSort({ ...sort, direction: sort.direction === "asc" ? "desc" : "asc" })}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true" data-direction={sort.direction}>
                <path d="M6 10V2.5M2.75 5.5 6 2.25 9.25 5.5" />
              </svg>
            </button>
          ) : (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="m3 4.5 3 3 3-3" />
            </svg>
          )}
        </div>
      ) : null}
    </div>
  );
}
