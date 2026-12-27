import { memo, type MouseEvent, type ReactElement } from "react";
import { Check } from "./check";
import type { DataTableColumn, DataTableLabels } from "./types";
import { valueIn } from "./values";

interface RowProps<Row> {
  row: Row;
  id: string;
  /** Its place among all that match, from 0. */
  place: number;
  columns: readonly DataTableColumn<Row>[];
  /** The column that names it. */
  name: DataTableColumn<Row> | undefined;
  /** Null when rows can't be chosen. */
  isPicked: boolean | null;
  onPick: (key: string, place: number, shift: boolean) => void;
  onPress: ((row: Row) => void) | undefined;
  labels: DataTableLabels;
}

function BodyRow<Row>(props: RowProps<Row>): ReactElement {
  const { row, id, place, columns, name, isPicked, onPick, onPress, labels } = props;
  const press = (event: MouseEvent<HTMLTableRowElement>): void => {
    // A control inside the row does its own job.
    if (event.target instanceof Element && event.target.closest("a, button, input, label, select, textarea")) return;
    if (!window.getSelection()?.toString()) onPress?.(row);
  };
  return (
    <tr
      role="row"
      data-key={id}
      data-place={place}
      data-picked={isPicked ? "" : undefined}
      data-pressable={onPress ? "" : undefined}
      // The headers are the first.
      aria-rowindex={place + 2}
      aria-selected={isPicked ?? undefined}
      onClick={onPress ? press : undefined}
    >
      {isPicked === null ? null : (
        <td role="cell" className="anwyn-data-table-check">
          <Check
            label={labels.select(String((name ? valueIn(name, row) : null) ?? id))}
            checked={isPicked}
            onPress={(shift) => onPick(id, place, shift)}
          />
        </td>
      )}
      {columns.map((column, at) => {
        const content = column.cell ? column.cell(row) : valueIn(column, row);
        return (
          <td
            key={column.id}
            role="cell"
            data-label={column.headerHidden ? undefined : column.header}
            data-align={column.align}
          >
            {at === 0 && onPress ? (
              <button type="button" className="anwyn-data-table-press" onClick={() => onPress(row)}>
                {content}
              </button>
            ) : (
              <div>{content}</div>
            )}
          </td>
        );
      })}
    </tr>
  );
}

/** One row. A scroll draws only those that are new. */
export const DrawnRow = memo(BodyRow) as typeof BodyRow;

/** The place of a row that isn't here yet. */
export function BlankRow({ place, columns, isSelectable }: { place: number; columns: number; isSelectable: boolean }) {
  return (
    <tr className="anwyn-data-table-blank" aria-hidden="true" data-place={place}>
      {isSelectable ? <td className="anwyn-data-table-check" /> : null}
      {Array.from({ length: columns }, (_, i) => (
        <td key={i}>
          <span />
        </td>
      ))}
    </tr>
  );
}
