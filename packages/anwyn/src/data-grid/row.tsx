import { memo, useRef, type ReactElement } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { isSaving, shownIn } from "./cell";
import { canEdit, valueIn, type Column } from "./columns";
import { Field } from "./field";
import type { Reader } from "./read";
import type { RowMarks } from "./board";
import type { Saves } from "./saves";
import type { DataGridLabels, GridValue } from "./types";
import type { Editing } from "./use-grid";
import { same } from "./values";

/** What every row shares. It changes only when the whole grid is drawn anew. */
export interface Look<Row> {
  id: string;
  columns: readonly Column<Row>[];
  reader: Reader;
  say: DataGridLabels;
  saves: Saves;
  editable: boolean;
  touch: boolean;
  onType: (text: string, broke: boolean) => void;
}

interface RowProps<Row> {
  row: Row;
  /** Its key, by which its own changes are known. */
  name: string;
  index: number;
  /** Another row has the same key, so nothing in it can be changed. */
  doubled: boolean;
  look: Look<Row>;
  marks: RowMarks | undefined;
  /** The columns selected here, -1 for none, and whether this is the first or last such row. */
  from: number;
  to: number;
  first: boolean;
  last: boolean;
  /** The column of the cell with the keys, or -1. */
  at: number;
  /** The same for what was copied, or is being filled. */
  dashFrom: number;
  dashTo: number;
  dashFirst: boolean;
  dashLast: boolean;
  editing: Editing | null;
}

const sides = (on: boolean, top: boolean, bottom: boolean, start: boolean, end: boolean): string | undefined =>
  on ? `in${top ? " t" : ""}${bottom ? " b" : ""}${start ? " s" : ""}${end ? " e" : ""}` : undefined;

const Tick = ({ on, open }: { on: boolean; open: boolean }): ReactElement => (
  <span className="anwyn-grid-box" data-box={open ? "" : undefined} data-on={on ? "" : undefined}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 8.5l2.75 2.75L12 5.5" />
    </svg>
  </span>
);

function Line<Row>({ row, name, index, doubled, look, marks, ...props }: RowProps<Row>): ReactElement {
  const { id, columns, reader, say, saves, editable, touch, onType } = look;
  const { from, to, first, last, at, dashFrom, dashTo, dashFirst, dashLast, editing } = props;
  const line = useRef<HTMLDivElement>(null);
  const before = useRef<readonly GridValue[] | null>(null);

  const values = columns.map((column): GridValue => shownIn(marks?.[column.id], valueIn(column, row)));

  // News from outside glows for a moment. What was changed here is no news.
  useIsoLayoutEffect(() => {
    const was = before.current;
    before.current = values;
    if (was?.length !== values.length || saves.ours.has(name)) return;
    values.forEach((value, i) => {
      const cell = line.current?.children[i];
      if (same(value, was[i]) || !cell || !("animate" in cell)) return;
      const glow = ["var(--anwyn-grid-news)", prefersReducedMotion() ? "var(--anwyn-grid-news)" : "transparent"];
      cell.animate(
        { boxShadow: glow.map((colour) => `inset 0 0 0 20em ${colour}`) },
        { duration: 1400, easing: "ease-in" },
      );
    });
  });

  return (
    <div
      ref={line}
      role="row"
      aria-rowindex={index + 2}
      className="anwyn-grid-row"
      data-row={index}
      style={{ top: `calc(var(--anwyn-grid-row) * ${index})` }}
    >
      {columns.map((column, i) => {
        const value = values[i];
        const mark = marks?.[column.id];
        const locked = !editable || doubled || !canEdit(column, row);
        const saving = isSaving(mark);
        const has = i === at;
        const own = has && editing?.column === column.id ? editing : null;
        const selected = i >= from && i <= to;
        const corner = last && i === to;
        const { kind, align, pinned } = column;
        const written = has ? reader.write(value, column) : "";
        return (
          <div
            key={column.id}
            role={i === 0 ? "rowheader" : "gridcell"}
            aria-colindex={i + 1}
            aria-selected={selected}
            aria-readonly={locked && editable ? true : undefined}
            aria-busy={saving || undefined}
            className="anwyn-grid-cell"
            data-col={i}
            data-at={has ? "" : undefined}
            data-kind={kind}
            data-end={align === "end" ? "" : undefined}
            data-pinned={pinned ? i : undefined}
            data-locked={locked && editable ? "" : undefined}
            data-sel={sides(selected, first, last, i === from, i === to)}
            data-dash={sides(i >= dashFrom && i <= dashTo, dashFirst, dashLast, i === dashFrom, i === dashTo)}
            data-refused={mark?.refused ? "" : undefined}
            data-editing={own ? "" : undefined}
            style={pinned ? { insetInlineStart: `var(--pin-${i})` } : undefined}
          >
            {kind === "check" && !column.source.format ? (
              <>
                <Tick on={value === true} open={!locked} />
                {has ? (
                  <span
                    id={`${id}-field`}
                    className="anwyn-grid-field"
                    data-focus=""
                    tabIndex={0}
                    role="checkbox"
                    aria-checked={value === true}
                    aria-label={column.header}
                    aria-readonly={locked}
                    aria-describedby={mark?.refused ? `${id}-note` : undefined}
                  />
                ) : null}
              </>
            ) : (
              <>
                {/* The field says it again, so that it isn't read twice. */}
                <span className="anwyn-grid-text" aria-hidden={(has && !touch) || undefined}>
                  {column.source.format ? column.source.format(value, row) : reader.show(value, column)}
                </span>
                {has ? (
                  <Field
                    id={`${id}-field`}
                    column={column}
                    text={written}
                    editing={own}
                    locked={locked}
                    touch={touch}
                    invalid={own?.reason !== undefined || mark?.refused !== undefined}
                    describedBy={(own?.reason ?? mark?.refused) ? `${id}-note` : undefined}
                    onType={onType}
                  />
                ) : null}
              </>
            )}
            {saving ? (
              <span className="anwyn-grid-saving" role="img" aria-label={say.saving} />
            ) : mark?.refused ? (
              <span className="anwyn-grid-flag" aria-hidden="true" />
            ) : null}
            {touch && !own && selected && first && i === from ? (
              <span className="anwyn-grid-handle" data-handle="start" />
            ) : null}
            {touch && !own && selected && corner ? <span className="anwyn-grid-handle" data-handle="end" /> : null}
            {!touch && editable && selected && corner && !own ? (
              <span className="anwyn-grid-fill" data-handle="fill" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export const GridRow = memo(Line) as typeof Line;
