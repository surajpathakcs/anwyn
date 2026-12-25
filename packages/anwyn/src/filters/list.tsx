// The rows to choose from.
import { useRef, useState, type CSSProperties, type ReactElement } from "react";
import { partsOf } from "../internal/find";
import { useHighlight } from "../internal/highlight";
import { useIsoLayoutEffect } from "../internal/ref";
import { Sign } from "./sign";
import type { Row } from "./offer-row";

/** A list of more has only the rows in view, each as tall as the others. */
const MANY = 100;
/** Drawn beyond the first one in view, and before it. The list is never taller than half of them. */
const AHEAD = 40;
const BEFORE = 10;

/** Which rows of many are drawn: those in view, the active one with its neighbours, and the first. */
function drawn(count: number, top: number, active: number): number[] {
  if (count <= MANY) return Array.from({ length: count }, (_, index) => index);
  const from = Math.min(top, count - 1);
  const all = new Set([0]);
  for (let at = from - BEFORE; at < from + AHEAD; at++) all.add(at);
  for (let at = active - 2; at <= active + 2; at++) all.add(at);
  return [...all].filter((at) => at >= 0 && at < count).sort((a, b) => a - b);
}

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
  const names = rows.map((row) => row.id).join("\n");
  useHighlight(list, active < 0 ? undefined : `${id}-${active}`, names);

  const count = rows.length;
  const isMany = count > MANY;
  /** The first row in view, to the nearest ten. */
  const [top, setTop] = useState(0);
  const look = (): void => {
    const el = list.current;
    if (el && isMany) setTop(Math.floor(((el.scrollTop / el.scrollHeight) * count) / BEFORE) * BEFORE || 0);
  };
  // The highlight may just have scrolled it.
  useIsoLayoutEffect(look, [active, names, isMany, count]);
  return (
    <div ref={list} className="anwyn-filters-list" data-anwyn-bare={count === 0 ? "" : undefined} onScroll={look}>
      {active < 0 ? null : <div className="anwyn-filters-mark" aria-hidden="true" />}
      <div
        role="listbox"
        id={`${id}-list`}
        aria-label={label}
        aria-busy={isBusy || undefined}
        aria-multiselectable={isMultiple || undefined}
        data-anwyn-many={isMany ? "" : undefined}
        style={isMany ? ({ "--count": count } as CSSProperties) : undefined}
      >
        {drawn(count, top, active)
          .map((index) => [rows[index], index] as const)
          .map(([row, index]) => (
            <div
              key={row.id}
              id={`${id}-${index}`}
              role="option"
              aria-setsize={isMany ? count : undefined}
              aria-posinset={isMany ? index + 1 : undefined}
              style={isMany ? ({ "--at": index } as CSSProperties) : undefined}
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
