// The rows to choose from.
import { useRef, type ReactElement } from "react";
import { partsOf } from "../internal/find";
import { useHighlight } from "../internal/highlight";
import { Sign } from "./sign";
import type { Row } from "./use-builder";

interface ListProps {
  id: string;
  label: string;
  rows: readonly Row[];
  active: number;
  /** The letters to pick out. */
  text: string;
  isBusy: boolean;
  isMultiple: boolean;
  onPoint: (id: string) => void;
}

export function List({ id, label, rows, active, text, isBusy, isMultiple, onPoint }: ListProps): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  useHighlight(list, active < 0 ? undefined : `${id}-${active}`, rows.map((row) => row.id).join("\n"));
  return (
    <div ref={list} className="anwyn-filters-list" data-anwyn-bare={rows.length === 0 ? "" : undefined}>
      {active < 0 ? null : <div className="anwyn-filters-mark" aria-hidden="true" />}
      <div
        role="listbox"
        id={`${id}-list`}
        aria-label={label}
        aria-busy={isBusy || undefined}
        aria-multiselectable={isMultiple || undefined}
      >
        {rows.map((row, index) => (
          <div
            key={row.id}
            id={`${id}-${index}`}
            role="option"
            aria-selected={row.isChosen ?? false}
            className="anwyn-filters-option"
            // Not on enter: rows also pass under a resting mouse when the list scrolls.
            onPointerMove={() => {
              if (index !== active) onPoint(row.id);
            }}
            onClick={row.act}
          >
            {row.field?.icon === undefined || row.field.icon === null ? null : (
              <span className="anwyn-filters-icon" aria-hidden="true">
                {row.field.icon}
              </span>
            )}
            <span className="anwyn-filters-name">
              {partsOf(row.label, text).map((part, at) =>
                part.found ? <b key={at}>{part.text}</b> : <span key={at}>{part.text}</span>,
              )}
            </span>
            {row.count === undefined ? null : <span className="anwyn-filters-count">{row.count}</span>}
            {row.goesOn ? <Sign is="on" /> : row.isChosen === undefined ? null : <Sign is="tick" />}
          </div>
        ))}
      </div>
    </div>
  );
}
