// The row above the table: search, the filters that are set, and what else can be changed.
import { useRef, useState, type ReactElement, type ReactNode } from "react";
import { Editor } from "./editors";
import { saidBy } from "./labels";
import { Panel } from "./panel";
import { Sign } from "./signs";
import type { DataTableColumn, DataTableFilter, DataTableLabels, DataTableView } from "./types";
import type { Change } from "./use-view";
import type { Choice } from "./values";

interface ToolsProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  view: DataTableView;
  change: Change;
  hasSearch: boolean;
  choices: (column: string) => Choice[];
  labels: DataTableLabels;
  locale: string;
  children: ReactNode;
}

type Open = { on: "fields" | "columns" } | { on: "filter"; column: string; byChip: boolean };

export function Tools<Row>(props: ToolsProps<Row>): ReactElement | null {
  const { columns, view, change, hasSearch, choices, labels, locale, children } = props;
  const [open, setOpen] = useState<Open | null>(null);
  const opener = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = (): void => setOpen(null);
  const show = (next: Open, by: HTMLElement): void => {
    opener.current = by;
    setOpen((old) => (JSON.stringify(old) === JSON.stringify(next) ? null : next));
  };

  const filterable = columns.filter((column) => column.filter);
  const hideable = columns.filter((column, i) => column.hideable ?? i > 0);
  const sortable = columns.filter((column) => column.sortable ?? !column.headerHidden);
  const edited = open?.on === "filter" ? columns.find(({ id }) => id === open.column) : undefined;
  // One that's being emptied stays until its panel has closed: it's what the panel stands beside.
  const chips = filterable.filter(
    ({ id }) => id in view.filters || (open?.on === "filter" && open.byChip && open.column === id),
  );
  const setFilter = (id: string, filter: DataTableFilter): void =>
    change({ filters: { ...view.filters, [id]: filter } });
  const drop = (id: string): void => {
    change({ filters: Object.fromEntries(Object.entries(view.filters).filter(([one]) => one !== id)) });
    close();
    root.current?.querySelector<HTMLElement>("[data-add]")?.focus({ preventScroll: true });
  };

  if (!hasSearch && filterable.length + hideable.length + sortable.length === 0 && !children) return null;
  return (
    <div ref={root} className="anwyn-data-table-tools">
      {hasSearch ? (
        <div className="anwyn-data-table-search">
          <Sign of="search" />
          <input
            type="search"
            autoComplete="off"
            aria-label={labels.search}
            placeholder={labels.search}
            value={view.search}
            onChange={(event) => change({ search: event.target.value })}
          />
        </div>
      ) : null}
      {filterable.length > 0 ? (
        <button
          type="button"
          data-add=""
          aria-haspopup="dialog"
          aria-expanded={open !== null && open.on !== "columns" && !("byChip" in open && open.byChip)}
          onClick={(event) => {
            const [only] = filterable;
            const next: Open =
              filterable.length === 1 ? { on: "filter", column: only.id, byChip: false } : { on: "fields" };
            // Inside a filter that was opened from here, a press closes it.
            if (open?.on === "filter" && !open.byChip) close();
            else show(next, event.currentTarget);
          }}
        >
          <Sign of="filter" />
          {labels.filter}
        </button>
      ) : null}
      {chips.map((column) => {
        const filter = view.filters[column.id] as DataTableFilter | undefined;
        const said = filter ? saidBy(filter, column, labels, locale) : "";
        return (
          <span key={column.id} className="anwyn-data-table-chip">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open?.on === "filter" && open.byChip && open.column === column.id}
              onClick={(event) => show({ on: "filter", column: column.id, byChip: true }, event.currentTarget)}
            >
              <span>{column.header}</span> {said}
            </button>
            <button
              type="button"
              aria-label={labels.remove(`${column.header}: ${said}`)}
              onClick={() => drop(column.id)}
            >
              <Sign of="cross" />
            </button>
          </span>
        );
      })}
      <div className="anwyn-data-table-more">
        {sortable.length > 0 ? (
          <Order columns={sortable} sort={view.sort} labels={labels} onSort={(sort) => change({ sort })} />
        ) : null}
        {hideable.length > 0 ? (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open?.on === "columns"}
            onClick={(event) => show({ on: "columns" }, event.currentTarget)}
          >
            <Sign of="columns" />
            {labels.columns}
          </button>
        ) : null}
        {children}
      </div>
      <Panel
        open={open ? `${open.on} ${edited?.id ?? ""}` : null}
        label={open?.on === "columns" ? labels.columns : (edited?.header ?? labels.filter)}
        opener={opener}
        onClose={close}
      >
        {open?.on === "columns" ? (
          <ul role="list">
            {hideable.map(({ id, header }) => (
              <li key={id}>
                <label>
                  <input
                    type="checkbox"
                    checked={!view.hidden.includes(id)}
                    onChange={(event) =>
                      change({
                        hidden: event.target.checked ? view.hidden.filter((one) => one !== id) : [...view.hidden, id],
                      })
                    }
                  />
                  <span>{header}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : null}
        {open?.on === "fields" ? (
          <ul role="list">
            {filterable.map(({ id, header }) => (
              <li key={id}>
                <button type="button" onClick={() => setOpen({ on: "filter", column: id, byChip: false })}>
                  <span>{header}</span>
                  <Sign of="on" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {edited ? (
          <>
            <p className="anwyn-data-table-title">{edited.header}</p>
            <Editor
              key={edited.id}
              column={edited}
              filter={view.filters[edited.id]}
              choices={() => choices(edited.id)}
              onChange={(filter) => setFilter(edited.id, filter)}
              labels={labels}
              locale={locale}
            />
          </>
        ) : null}
      </Panel>
    </div>
  );
}

interface OrderProps<Row> extends Pick<DataTableView, "sort"> {
  columns: readonly DataTableColumn<Row>[];
  labels: DataTableLabels;
  onSort: (sort: DataTableView["sort"]) => void;
}

/** What the headers do, for the narrow form that has none. */
function Order<Row>({ columns, sort, labels, onSort }: OrderProps<Row>): ReactElement {
  return (
    <div className="anwyn-data-table-order">
      <select
        aria-label={labels.sortBy}
        value={sort?.column ?? ""}
        onChange={({ target }) => onSort(target.value ? { column: target.value, direction: "asc" } : null)}
      >
        <option value="">{labels.sortBy}</option>
        {columns.map(({ id, header }) => (
          <option key={id} value={id}>
            {header}
          </option>
        ))}
      </select>
      {sort ? (
        <button
          type="button"
          aria-label={sort.direction === "asc" ? labels.ascending : labels.descending}
          data-direction={sort.direction}
          onClick={() => onSort({ ...sort, direction: sort.direction === "asc" ? "desc" : "asc" })}
        >
          <Sign of="up" />
        </button>
      ) : null}
    </div>
  );
}
