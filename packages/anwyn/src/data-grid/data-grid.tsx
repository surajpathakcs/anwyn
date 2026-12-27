import { useMemo, useRef, type FocusEvent, type ReactElement } from "react";
import { asText } from "../internal/key";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { clipboardOf } from "./clipboard";
import { tracksOf } from "./columns";
import { Head } from "./head";
import { Choices, Note, Refused, Tools } from "./notes";
import { cellAt, edgesIn } from "./range";
import { GridRow, type Look } from "./row";
import type { DataGridProps } from "./types";
import { editorOf, optionsFor } from "./use-editor";
import { useGrid } from "./use-grid";
import { useKeys } from "./use-keys";
import { useLeaving } from "./use-leaving";
import { usePointer } from "./use-pointer";
import { verbsOf } from "./use-verbs";
import { useRefused } from "./use-refused";
import { useView } from "./use-view";
import { useWidths } from "./use-widths";

/** A spreadsheet's hands on your own data: select, type, paste, fill and undo, and each save shows where it happens. */
export function DataGrid<Row>({
  label,
  columns: asked,
  rows: given,
  keyOf: keyGiven,
  onChange,
  onWidthsChange,
  empty,
  locale,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: DataGridProps<Row>): ReactElement {
  const keyOf = useMemo(() => asText(keyGiven), [keyGiven]);
  const id = useDomId("anwyn-grid");
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(ref, root);
  const grid = useGrid({ columns: asked, rows: given, keyOf, onChange, locale, labels }, scroller);
  const { rows, columns, places, range, rect, at, editing, marks, said, say, reader, saves, editable } = grid;
  const view = useView(scroller, rows.length);
  const verbs = verbsOf(grid);
  const editor = editorOf(grid, verbs);
  const widths = useWidths(grid, onWidthsChange);
  const keys = useKeys(grid, verbs, editor, widths, view.page);
  const pointer = usePointer(grid, { verbs, editor, keys, view, widths });
  const { touch } = pointer;
  useLeaving(editing?.touched === true, editor.finish, saves);

  const typed = useLatest((text: string, broke: boolean): void => {
    keys.engage(true);
    if (!broke) editor.type(text);
    else if (editor.finish()) keys.onwards(false, false);
  });
  const look = useMemo(
    (): Look<Row> => ({
      ...{ id, columns, reader, say, saves, editable, touch },
      onType: (text, broke) => typed.current(text, broke),
    }),
    [id, columns, reader, say, saves, editable, touch, typed],
  );

  const onFocus = (event: FocusEvent): void => {
    if (event.target !== event.currentTarget && !event.target.hasAttribute("data-focus")) return;
    grid.keep(true);
    if (!range && rows.length > 0 && columns.length > 0) grid.select(cellAt(at.row, at.col));
  };
  const onBlur = (event: FocusEvent): void => {
    // Gone to another cell, or to another window, from which it comes back by itself.
    if (scroller.current?.contains(event.relatedTarget) || !document.hasFocus()) return;
    grid.keep(false);
    keys.engage(false);
    editor.finish();
  };

  const clipboard = clipboardOf(grid, verbs);
  const key = places.keys[at.row] ?? "";
  const column = columns.at(at.col);
  const cell = `${key} ${column?.id}`;
  const mark = range && column && !places.doubled.has(key) ? marks.get(key)?.[column.id] : undefined;
  const own = editing && range ? editing : null;
  const reason = own ? own.reason : mark?.refused?.reason;
  const act = own ? undefined : mark?.refused?.act;
  const options = optionsFor(columns, own);

  const { refused, next } = useRefused(grid);
  const elsewhere = refused.length > (mark?.refused ? 1 : 0);
  const backTo = (): void => {
    grid.keep(true);
    grid.setSaid({ text: "", loud: false });
  };

  const dash = pointer.filling ?? grid.dash;
  const drawn = view.rows([at.row, range?.row.head ?? 0]);
  return (
    <div {...rest} ref={setRoot} className={cx("anwyn-grid", className)} data-anwyn-theme={theme}>
      <div className="anwyn-grid-in">
        <div
          ref={scroller}
          role="grid"
          aria-label={label}
          aria-describedby={`${id}-help`}
          aria-rowcount={rows.length + 1}
          aria-colcount={columns.length}
          aria-multiselectable="true"
          aria-readonly={!editable}
          className="anwyn-grid-scroll"
          tabIndex={rows.length === 0 || columns.length === 0 ? 0 : -1}
          style={tracksOf(columns, widths.widths)}
          onKeyDown={keys.onKeyDown}
          onFocus={onFocus}
          onBlur={onBlur}
          {...clipboard.on}
          onPointerDown={pointer.onPointerDown}
          onMouseDown={pointer.onMouseDown}
          onClick={pointer.onClick}
          onDoubleClick={pointer.onDoubleClick}
        >
          <Head columns={columns} rect={rect} />
          {rows.length === 0 ? (
            <div role="row" className="anwyn-grid-empty">
              <div role="gridcell" aria-colspan={Math.max(1, columns.length)}>
                {empty ?? say.empty}
              </div>
            </div>
          ) : (
            <div
              role="rowgroup"
              data-body=""
              className="anwyn-grid-body"
              style={{ height: `calc(var(--anwyn-grid-row) * ${rows.length})` }}
            >
              {drawn.map((index) => {
                const name = places.keys[index];
                const [from, to, first, last] = edgesIn(index, rect);
                const [dashFrom, dashTo, dashFirst, dashLast] = edgesIn(index, dash);
                return (
                  <GridRow
                    key={places.index.get(name) === index ? name : `${name} ${index}`}
                    {...{ name, index, look, from, to, first, last, dashFrom, dashTo, dashFirst, dashLast }}
                    row={rows[index]}
                    doubled={places.doubled.has(name)}
                    marks={places.doubled.has(name) ? undefined : marks.get(name)}
                    at={index === at.row ? at.col : -1}
                    editing={own?.key === name ? own : null}
                  />
                );
              })}
            </div>
          )}
        </div>

        {said.loud && said.text ? (
          <div className="anwyn-grid-said" aria-hidden="true">
            <span>{said.text}</span>
          </div>
        ) : elsewhere && next && !own ? (
          <Refused
            say={say}
            count={refused.length}
            onShow={() => {
              backTo();
              grid.select(cellAt(next.row, next.col));
            }}
            onDismiss={() => {
              backTo();
              saves.forget(refused.map(({ row, col }) => verbs.nameOf(row, col)));
            }}
          />
        ) : null}
        {reason ? (
          <Note
            id={`${id}-note`}
            {...{ cell, scroller, reason }}
            again={say.again}
            onAgain={
              act === undefined
                ? undefined
                : () => {
                    backTo();
                    saves.again(act);
                  }
            }
          />
        ) : null}
        {own && options && options.length > 0 && column && !reason ? (
          <Choices
            id={`${id}-field`}
            {...{ cell, scroller, options }}
            label={column.header}
            pick={own.pick}
            onPick={(index) => editor.finish(false, index)}
          />
        ) : null}
        {editable && rows.length > 0 ? (
          <Tools
            say={say}
            acts={{
              edit: pointer.edit,
              copy: clipboard.copy,
              paste: clipboard.paste,
              clear: verbs.clear,
              undo: () => verbs.travel("undo"),
              redo: () => verbs.travel("redo"),
            }}
          />
        ) : null}
        <span id={`${id}-help`} hidden>
          {say.help}
        </span>
        <span role="status" style={srOnly}>
          {said.text}
        </span>
      </div>
    </div>
  );
}
