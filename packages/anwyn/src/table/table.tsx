import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactElement } from "react";
import { asText } from "../internal/key";
import { cx } from "../internal/cx";
import { add, rangeOf, toggle } from "../internal/range";
import { useEdges } from "../internal/use-edges";
import { Check } from "./check";
import { Edge } from "./edge";
import { nextSort, sortRows, valueIn } from "./sort";
import type { TableProps, TableSort } from "./types";
import { Tools } from "./tools";
import { useFlip } from "./use-flip";

/** A table that sorts, selects and stays readable: rows travel to their new places, and narrow spaces get cards. */
export function Table<Row>({
  columns,
  rows,
  keyOf: given,
  caption,
  sort,
  defaultSort = null,
  onSortChange,
  selectable = false,
  selected,
  defaultSelected = [],
  onSelectedChange,
  actions,
  empty = "Nothing here yet.",
  loading = false,
  stickyHeader = false,
  onRowPress,
  theme = "auto",
  className,
  ...rest
}: TableProps<Row>): ReactElement {
  const keyOf = asText(given);
  const scroller = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  const head = useRef<HTMLTableRowElement>(null);
  const anchor = useRef<string | null>(null);
  const [ownSort, setOwnSort] = useState<TableSort | null>(defaultSort);
  const [ownPicked, setOwnPicked] = useState<readonly string[]>(defaultSelected);
  const [widths, setWidths] = useState<Record<string, number> | null>(null);

  const by = sort === undefined ? ownSort : sort;
  const shown = sortRows(rows, columns, by);
  const keys = shown.map(keyOf);
  const picked = selected ?? ownPicked;
  const has = new Set(picked);
  const chosen = shown.filter((row) => has.has(keyOf(row)));
  const all = keys.length > 0 && chosen.length === keys.length;
  const span = columns.length + (selectable ? 1 : 0);

  const measure = useFlip(body, JSON.stringify(keys));
  useEdges(scroller, columns.length);

  // The actions go with the last chosen row. Focus that was on one moves to "select all".
  const inBar = useRef(false);
  const none = chosen.length === 0;
  useEffect(() => {
    if (!none || !inBar.current) return;
    inBar.current = false;
    const at = document.activeElement;
    if (at && at !== document.body && !at.closest(".anwyn-table-bar")) return;
    // The headers' box, or where it's narrow the one that stands in for it: a hidden box doesn't take the focus.
    const table = head.current?.closest(".anwyn-table");
    for (const place of ["thead", ".anwyn-table-tools"]) {
      const box = table?.querySelector<HTMLElement>(`${place} [data-anwyn-all] input`);
      box?.focus({ preventScroll: true });
      if (box && document.activeElement === box) return;
    }
  }, [none]);

  const pick = (next: string[]): void => {
    setOwnPicked(next);
    onSelectedChange?.(next);
  };
  const choose = (key: string, shift: boolean): void => {
    const on = !has.has(key);
    const from = anchor.current;
    anchor.current = key;
    if (!shift || from === null) {
      pick(toggle(picked, key));
      return;
    }
    const range = rangeOf(keys, from, key);
    pick(on ? add(picked, range) : picked.filter((other) => !range.includes(other)));
  };
  const pickAll = (): void => pick(all ? picked.filter((key) => !keys.includes(key)) : add(picked, keys));
  const order = (next: TableSort | null): void => {
    measure();
    setOwnSort(next);
    onSortChange?.(next);
  };

  // Every column's width as drawn, so that moving one edge leaves the others be.
  const drawn = (): Record<string, number> => {
    const cells = Array.from(head.current?.querySelectorAll<HTMLElement>("th[data-column]") ?? []);
    return Object.fromEntries(cells.map((cell) => [cell.dataset.column ?? "", cell.offsetWidth]));
  };
  const resize = (column: string, width: number): void => {
    setWidths((old) => ({ ...(old ?? drawn()), [column]: width }));
  };
  const fixed: CSSProperties | undefined = widths
    ? {
        tableLayout: "fixed",
        width: `calc(${Object.values(widths).reduce((sum, w) => sum + w, 0)}px + ${selectable ? "3rem" : "0px"})`,
      }
    : undefined;

  const press = (event: MouseEvent<HTMLTableRowElement>, row: Row): void => {
    // A control inside the row does its own job.
    if ((event.target as Element).closest("a, button, input, label, select, textarea")) return;
    if (window.getSelection()?.toString()) return;
    onRowPress?.(row);
  };

  return (
    <div
      {...rest}
      className={cx("anwyn-table", className)}
      data-anwyn-theme={theme}
      data-anwyn-selectable={selectable || undefined}
      data-anwyn-sticky={stickyHeader || undefined}
    >
      <div className="anwyn-table-in">
        {/* Never inert: a live region that has only just appeared is often not read. */}
        {actions ? (
          <div
            className="anwyn-table-bar"
            data-anwyn-open={chosen.length > 0 || undefined}
            onFocus={() => {
              inBar.current = true;
            }}
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) inBar.current = false;
            }}
          >
            <span role="status">{chosen.length > 0 ? `${chosen.length} selected` : ""}</span>
            {chosen.length > 0 ? actions(chosen, () => pick([])) : null}
          </div>
        ) : null}
        <Tools
          title={caption}
          columns={columns}
          sort={by}
          onSort={order}
          choice={selectable ? { all, some: chosen.length > 0, onToggle: pickAll } : null}
        />
        <div ref={scroller} className="anwyn-table-scroll">
          <table role="table" aria-busy={loading || undefined} style={fixed}>
            <caption>{caption}</caption>
            <thead role="rowgroup">
              <tr role="row" ref={head}>
                {selectable ? (
                  <th role="columnheader" scope="col" className="anwyn-table-check" data-anwyn-all="">
                    <label>
                      <Check
                        label="Select all rows"
                        checked={all}
                        mixed={!all && chosen.length > 0}
                        onClick={pickAll}
                      />
                    </label>
                  </th>
                ) : null}
                {columns.map((column) => {
                  const direction = by?.column === column.id ? by.direction : null;
                  return (
                    <th
                      key={column.id}
                      role="columnheader"
                      scope="col"
                      data-column={column.id}
                      data-align={column.align}
                      data-sortable={column.sortable ? "" : undefined}
                      aria-sort={direction ? (direction === "asc" ? "ascending" : "descending") : undefined}
                      style={{ width: widths?.[column.id] ?? column.width }}
                    >
                      {column.sortable ? (
                        <button type="button" onClick={() => order(nextSort(by, column.id))}>
                          <span>{column.header}</span>
                          <svg viewBox="0 0 12 12" aria-hidden="true" data-direction={direction ?? undefined}>
                            <path d="M6 10V2.5M2.75 5.5 6 2.25 9.25 5.5" />
                          </svg>
                        </button>
                      ) : (
                        <span>{column.header}</span>
                      )}
                      <Edge
                        label={`Width of ${column.header}`}
                        width={widths?.[column.id]}
                        onStart={() => {
                          const now = drawn();
                          setWidths((old) => old ?? now);
                          return widths?.[column.id] ?? now[column.id];
                        }}
                        onWidth={(width) => resize(column.id, width)}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody role="rowgroup" ref={body}>
              {shown.map((row, i) => {
                const key = keys[i];
                const on = has.has(key);
                return (
                  <tr
                    key={key}
                    role="row"
                    data-key={key}
                    data-picked={on || undefined}
                    data-joined-above={(on && i > 0 && has.has(keys[i - 1])) || undefined}
                    data-joined-below={(on && i < keys.length - 1 && has.has(keys[i + 1])) || undefined}
                    data-pressable={onRowPress ? true : undefined}
                    onClick={onRowPress ? (event) => press(event, row) : undefined}
                  >
                    {selectable ? (
                      <td role="cell" className="anwyn-table-check">
                        <label>
                          <Check
                            label={`Select ${String((columns[0] ? valueIn(columns[0], row) : null) ?? key)}`}
                            checked={on}
                            onClick={(shift) => choose(key, shift)}
                          />
                        </label>
                      </td>
                    ) : null}
                    {columns.map((column, at) => {
                      const content = column.cell ? column.cell(row) : valueIn(column, row);
                      return (
                        <td key={column.id} role="cell" data-label={column.header} data-align={column.align}>
                          {at === 0 && onRowPress ? (
                            <button type="button" className="anwyn-table-press" onClick={() => onRowPress(row)}>
                              {content}
                            </button>
                          ) : (
                            <span>{content}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {shown.length === 0 && !loading ? (
                <tr role="row" className="anwyn-table-empty">
                  <td role="cell" colSpan={span}>
                    {empty}
                  </td>
                </tr>
              ) : null}
              {shown.length === 0 && loading
                ? [0, 1, 2].map((i) => (
                    <tr key={i} className="anwyn-table-wait" aria-hidden="true">
                      {Array.from({ length: span }, (_, at) => (
                        <td key={at}>
                          <span />
                        </td>
                      ))}
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
