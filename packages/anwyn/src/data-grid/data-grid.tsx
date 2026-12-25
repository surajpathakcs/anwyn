import { useMemo, useRef, type ClipboardEvent, type FocusEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { tracksOf } from "./columns";
import { Choices, Note, Tools } from "./notes";
import { cellAt, holds } from "./range";
import { GridRow, type Look } from "./row";
import type { DataGridProps } from "./types";
import { editorOf, optionsFor } from "./use-editor";
import { useGrid } from "./use-grid";
import { useKeys } from "./use-keys";
import { usePointer } from "./use-pointer";
import { verbsOf } from "./use-verbs";
import { useView } from "./use-view";
import { useWidths } from "./use-widths";

/** A spreadsheet's hands on your own data: select, type, paste, fill and undo, and each save shows where it happens. */
export function DataGrid<Row>({
  label,
  columns: asked,
  rows: given,
  keyOf,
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

  const ours = (event: ClipboardEvent): boolean =>
    rows.length > 0 && editing === null && (event.target as Element).closest("[data-focus]") !== null;
  const onCopy = (event: ClipboardEvent): void => {
    if (!ours(event)) return;
    event.preventDefault();
    const { text, html } = verbs.copy();
    event.clipboardData.setData("text/plain", text);
    event.clipboardData.setData("text/html", html);
  };
  const onPaste = (event: ClipboardEvent): void => {
    if (!ours(event)) return;
    event.preventDefault();
    verbs.paste(event.clipboardData.getData("text/plain"));
  };

  /** The clipboard without a key: the browser may ask first, or say no. */
  const reach = (act: () => Promise<void>): void => {
    const no = (): void => grid.setSaid({ text: say.clipboard, loud: true });
    if ("clipboard" in navigator) act().catch(no);
    else no();
  };

  const key = places.keys[at.row] ?? "";
  const column = columns.at(at.col);
  const cell = `${key} ${column?.id}`;
  const mark = range && column ? marks.get(key)?.[column.id] : undefined;
  const own = editing && range ? editing : null;
  const reason = own ? own.reason : mark?.refused?.reason;
  const act = own ? undefined : mark?.refused?.act;
  const options = optionsFor(columns, own);

  const refused = useMemo(() => {
    const found: { row: number; col: number }[] = [];
    for (const [name, row] of marks) {
      const index = places.index.get(name);
      if (index === undefined) continue;
      columns.forEach((one, col) => row[one.id]?.refused && found.push({ row: index, col }));
    }
    return found.sort((a, b) => a.row - b.row || a.col - b.col);
  }, [marks, places, columns]);
  /** The next after the cell with the keys, and round again. */
  const next = refused.find(({ row, col }) => row > at.row || (row === at.row && col > at.col)) ?? refused.at(0);
  const elsewhere = refused.length > (mark?.refused ? 1 : 0);
  const backTo = (): void => {
    grid.keep(true);
    grid.setSaid({ text: "", loud: false });
  };

  const dash = pointer.filling ?? grid.dash;
  const drawn = view.rows([at.row, range?.row.head ?? 0]);
  const lineOf = (index: number, box: typeof rect): [number, number, boolean, boolean] =>
    box && holds(box, index, box.left)
      ? [box.left, box.right, index === box.top, index === box.bottom]
      : [-1, -2, false, false];

  return (
    <div {...rest} ref={setRoot} className={cx("anwyn-grid", className)} data-anwyn-theme={theme}>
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
        onCopy={onCopy}
        onCut={(event) => {
          if (!ours(event)) return;
          onCopy(event);
          verbs.clear();
        }}
        onPaste={onPaste}
        onPointerDown={pointer.onPointerDown}
        onMouseDown={pointer.onMouseDown}
        onClick={pointer.onClick}
        onDoubleClick={pointer.onDoubleClick}
      >
        <div role="rowgroup" className="anwyn-grid-head">
          <div role="row" aria-rowindex={1} className="anwyn-grid-line">
            {columns.map(({ id: name, header, align, pinned }, i) => (
              <div
                key={name}
                role="columnheader"
                aria-colindex={i + 1}
                className="anwyn-grid-title"
                data-head={i}
                data-end={align === "end" ? "" : undefined}
                data-pinned={pinned ? i : undefined}
                data-on={rect && i >= rect.left && i <= rect.right ? "" : undefined}
                title={header}
                style={pinned ? { insetInlineStart: `var(--pin-${i})` } : undefined}
              >
                <span className="anwyn-grid-text">{header}</span>
                <span className="anwyn-grid-grip" data-grip={i} />
              </div>
            ))}
          </div>
        </div>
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
              const [from, to, first, last] = lineOf(index, rect);
              const [dashFrom, dashTo, dashFirst, dashLast] = lineOf(index, dash);
              return (
                <GridRow
                  key={places.index.get(name) === index ? name : `${name} ${index}`}
                  {...{ name, index, look, from, to, first, last, dashFrom, dashTo, dashFirst, dashLast }}
                  row={rows[index]}
                  marks={marks.get(name)}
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
        <div className="anwyn-grid-said" data-refused="">
          <span>{say.refused(refused.length)}</span>
          <button
            type="button"
            onClick={() => {
              backTo();
              grid.select(cellAt(next.row, next.col));
            }}
          >
            {say.show}
          </button>
          <button
            type="button"
            onClick={() => {
              backTo();
              saves.forget(refused.map(({ row, col }) => verbs.nameOf(row, col)));
            }}
          >
            {say.dismiss}
          </button>
        </div>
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
            copy: () => reach(() => navigator.clipboard.writeText(verbs.copy().text)),
            paste: () => reach(async () => verbs.paste(await navigator.clipboard.readText())),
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
  );
}
