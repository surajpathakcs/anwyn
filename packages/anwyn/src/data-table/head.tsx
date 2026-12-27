import { useRef, useState, type CSSProperties, type ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import { Check } from "./check";
import { Edge } from "./edge";
import { Sign } from "./signs";
import type { DataTableColumn, DataTableLabels, DataTableSort } from "./types";
import type { Picked } from "./use-picked";
import { nextSort } from "./values";

export const WIDTH = 160;

interface HeadProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  sort: DataTableSort | null;
  onSort: (sort: DataTableSort | null) => void;
  /** Null when rows can't be chosen. */
  picked: Picked | null;
  widths: Readonly<Record<string, number>> | null;
  onWidths: (widths: Record<string, number>) => void;
  labels: DataTableLabels;
}

export function Head<Row>({ columns, sort, onSort, picked, widths, onWidths, labels }: HeadProps<Row>): ReactElement {
  const line = useRef<HTMLTableRowElement>(null);
  // Every column as wide as it's drawn, so moving one edge leaves the others be.
  const [from, setFrom] = useState<Record<string, number>>({});
  const drawn = (): Record<string, number> => {
    const cells = Array.from(line.current?.querySelectorAll<HTMLElement>("th[data-column]") ?? []);
    return { ...widths, ...Object.fromEntries(cells.map((cell) => [cell.dataset.column ?? "", cell.offsetWidth])) };
  };
  return (
    <thead role="rowgroup">
      <tr role="row" ref={line} aria-rowindex={1}>
        {picked ? (
          <th role="columnheader" scope="col" className="anwyn-data-table-check">
            {picked.all ? (
              <Check
                label={labels.selectAll}
                checked={picked.all.isOn}
                mixed={picked.all.isMixed}
                onPress={picked.all.toggle}
              />
            ) : (
              <span style={srOnly}>{labels.selected("")}</span>
            )}
          </th>
        ) : null}
        {columns.map(({ id, header, align, headerHidden = false, sortable = !headerHidden, width = WIDTH }) => {
          const direction = sort?.column === id ? sort.direction : undefined;
          return (
            <th
              key={id}
              role="columnheader"
              scope="col"
              data-column={id}
              data-align={align}
              aria-sort={direction && (direction === "asc" ? "ascending" : "descending")}
              style={{ width: widths?.[id] ?? width }}
            >
              {sortable ? (
                <button type="button" data-direction={direction} onClick={() => onSort(nextSort(sort, id))}>
                  <span>{header}</span>
                  <Sign of="up" />
                </button>
              ) : (
                <span style={headerHidden ? srOnly : undefined}>{header}</span>
              )}
              <Edge
                label={labels.width(header)}
                width={widths?.[id] ?? width}
                onStart={() => {
                  const now = drawn();
                  setFrom(now);
                  return now[id] ?? width;
                }}
                onWidth={(to) => onWidths({ ...from, ...widths, [id]: to })}
              />
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

/** Fits the space there is until an edge has been moved. After that every column is as wide as it was left. */
export function widthOf<Row>(
  columns: readonly DataTableColumn<Row>[],
  widths: Readonly<Record<string, number>> | null,
  isSelectable: boolean,
): CSSProperties {
  const sum = columns.reduce((all, { id, width = WIDTH }) => all + (widths?.[id] ?? width), isSelectable ? 48 : 0);
  return widths ? { width: sum } : { minWidth: sum };
}
