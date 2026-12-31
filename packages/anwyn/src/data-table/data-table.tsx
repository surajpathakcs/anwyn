import { useMemo, useRef, useState, type ReactElement } from "react";
import { asText } from "../internal/key";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useEdges } from "../internal/use-edges";
import { Foot } from "./foot";
import { Head, widthOf } from "./head";
import { english } from "./labels";
import { BlankRow, DrawnRow } from "./row";
import { Tools } from "./tools";
import type { DataTableProps } from "./types";
import { useLoaded } from "./use-loaded";
import { usePicked } from "./use-picked";
import { useRows } from "./use-rows";
import { useView } from "./use-view";
import { useWindow } from "./use-window";
import { piecesOf } from "./window";

/** Rows fetched at a time for one long list, and drawn blank before any have come. */
const BLOCK = 50;
const WAITING = 8;

/**
 * A table for real amounts of data: search, filters, order, pages or one long list, and columns that can be put away.
 * Give it `rows` and it does the work, or `load` and your server does.
 */
export function DataTable<Row>(props: DataTableProps<Row>): ReactElement {
  const {
    columns,
    rows,
    loading = false,
    load,
    first,
    version,
    keyOf: keyGiven,
    caption,
    search = false,
    pageSize,
    view: givenView,
    defaultView,
    onViewChange,
    selectable = false,
    selected,
    defaultSelected,
    onSelectedChange,
    actions,
    onRowPress,
    tools,
    empty = "Nothing here yet",
    locale = "en-US",
    labels: words,
    theme = "auto",
    className,
    ref,
    ...rest
  } = props;
  const keyOf = useMemo(() => asText(keyGiven), [keyGiven]);
  const labels = useMemo(() => ({ ...english, ...words }), [words]);
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const scroller = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const [view, change] = useView({ view: givenView, defaultView, onViewChange });
  const [widths, setWidths] = useState<Record<string, number> | null>(null);
  /** The row with the focus stays drawn, however far it's scrolled away. */
  const [kept, setKept] = useState<number | null>(null);

  const size = pageSize === undefined ? undefined : Math.max(1, Math.floor(pageSize));
  const isPaged = size !== undefined;
  const key = JSON.stringify([view.search, view.filters, view.sort]);
  // How many there were last time, since the rows to ask for depend on it.
  const [known, setKnown] = useState<number | undefined>(load ? first?.total : rows.length);
  const seen = useWindow({ scroller, count: known ?? WAITING, isPaged, key });
  const pagesOf = (total: number | undefined): number => (size && total !== undefined ? Math.ceil(total / size) : 1);
  const pageOf = (total: number | undefined): number =>
    Math.max(
      1,
      total === undefined ? Math.floor(view.page) || 1 : Math.min(pagesOf(total), Math.floor(view.page) || 1),
    );

  const firstBlock = Math.floor(seen.span.from / BLOCK);
  const lastBlock = Math.floor(Math.max(seen.span.from, seen.span.to - 1) / BLOCK);
  const wanted = isPaged
    ? [pageOf(known) - 1]
    : Array.from({ length: lastBlock - firstBlock + 1 }, (_, i) => firstBlock + i);
  const here = useRows({ rows, columns, keyOf, view, loading, locale });
  const there = useLoaded({ load, first, version, columns, view, size: size ?? BLOCK, wanted, isPaged, locale });
  const source = load ? there : here;
  const { total } = source;
  if (total !== known) setKnown(total);

  const page = pageOf(total);
  const count = total ?? (source.hasFailed ? 0 : WAITING);
  const span = size
    ? { from: (page - 1) * size, to: Math.min(count, page * size) }
    : { from: Math.min(seen.span.from, Math.max(0, count - 1)), to: Math.min(count, seen.span.to) };
  const pieces = size
    ? Array.from({ length: Math.max(0, span.to - span.from) }, (_, i) => ({ row: span.from + i }))
    : piecesOf(span, count, kept);

  const shown = useMemo(() => columns.filter(({ id }) => !view.hidden.includes(id)), [columns, view.hidden]);
  const picked = usePicked({
    selected,
    defaultSelected,
    onSelectedChange,
    keyOf,
    source,
    page: size ? span : null,
  });
  useEdges(scroller, shown.length);

  const isNarrowed = view.search.trim() !== "" || Object.keys(view.filters).length > 0;
  const across = shown.length + (selectable ? 1 : 0);
  const isChosen = selectable && picked.keys.length > 0;
  const turn = (to: number): void => {
    change({ page: to });
    // From the foot of a long page, the next one is read from its top.
    if ((root.current?.getBoundingClientRect().top ?? 0) < 0) root.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-data-table", className)}
      data-anwyn-theme={theme}
      data-anwyn-selectable={selectable || undefined}
      data-anwyn-long={isPaged ? undefined : ""}
    >
      <div className="anwyn-data-table-in">
        <Tools
          columns={columns}
          view={view}
          change={change}
          hasSearch={search}
          choices={source.choices}
          labels={labels}
          locale={locale}
        >
          {tools}
        </Tools>
        {selectable && actions ? (
          <div className="anwyn-data-table-bar">
            <span role="status">{labels.selected(picked.keys.length.toLocaleString(locale))}</span>
            {isChosen ? actions(picked.keys, picked.clear) : null}
          </div>
        ) : null}
        <div
          ref={scroller}
          className="anwyn-data-table-scroll"
          // A long list has to be reached by its own keys.
          {...(isPaged ? {} : { tabIndex: 0, role: "region", "aria-label": caption })}
        >
          <table
            role="table"
            aria-rowcount={total === undefined ? -1 : total + 1}
            aria-busy={source.isBusy || undefined}
            style={widthOf(shown, widths, selectable)}
          >
            <caption style={srOnly}>{caption}</caption>
            <Head
              columns={shown}
              sort={view.sort}
              onSort={(sort) => change({ sort })}
              picked={selectable ? picked : null}
              widths={widths}
              onWidths={setWidths}
              labels={labels}
            />
            <tbody
              role="rowgroup"
              onFocus={(event) => {
                const place = event.target.closest<HTMLElement>("tr[data-place]")?.dataset.place;
                setKept(place === undefined ? null : Number(place));
              }}
              onBlur={() => setKept(null)}
            >
              {pieces.map((piece) => {
                if ("gap" in piece) {
                  return (
                    <tr key={`gap-${piece.at}`} aria-hidden="true" className="anwyn-data-table-gap">
                      <td colSpan={across} style={{ height: piece.gap * seen.row }} />
                    </tr>
                  );
                }
                const row = source.at(piece.row);
                if (row === undefined) {
                  return (
                    <BlankRow
                      key={`at-${piece.row}`}
                      place={piece.row}
                      columns={shown.length}
                      isSelectable={selectable}
                    />
                  );
                }
                const id = keyOf(row);
                return (
                  <DrawnRow
                    key={id}
                    row={row}
                    id={id}
                    place={piece.row}
                    columns={shown}
                    name={columns[0]}
                    isPicked={selectable ? picked.has.has(id) : null}
                    onPick={picked.toggle}
                    onPress={onRowPress}
                    labels={labels}
                  />
                );
              })}
              {count === 0 && !source.hasFailed ? (
                <tr role="row" className="anwyn-data-table-empty">
                  <td role="cell" colSpan={across}>
                    {isNarrowed ? (
                      <>
                        <p>{labels.nothing}</p>
                        <button
                          type="button"
                          onClick={() => {
                            // The button is about to go. The line below says what has come back.
                            status.current?.focus({ preventScroll: true });
                            change({ search: "", filters: {} });
                          }}
                        >
                          {labels.clear}
                        </button>
                      </>
                    ) : (
                      empty
                    )}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <Foot
          total={total}
          pageSize={size}
          page={page}
          pages={pagesOf(total)}
          onPage={turn}
          isBusy={source.isBusy}
          hasFailed={source.hasFailed}
          onRetry={source.retry}
          status={status}
          labels={labels}
          locale={locale}
        />
      </div>
    </div>
  );
}
