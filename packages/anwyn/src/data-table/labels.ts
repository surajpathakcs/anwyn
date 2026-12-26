import type { DataTableColumn, DataTableFilter, DataTableLabels } from "./types";

export const english: DataTableLabels = {
  search: "Search",
  filter: "Filter",
  columns: "Columns",
  sortBy: "Sort by",
  ascending: "Ascending",
  descending: "Descending",
  remove: (filter) => `Remove ${filter}`,
  clear: "Clear all",
  find: "Find",
  contains: "Contains",
  from: "From",
  to: "To",
  least: (value) => `from ${value}`,
  most: (value) => `up to ${value}`,
  between: (from, to) => `${from} to ${to}`,
  others: (first, count) => `${first} and ${count} more`,
  count: (rows, written) => (rows === 1 ? "1 row" : `${written} rows`),
  range: (from, to, of) => `${from} to ${to} of ${of}`,
  selected: (count) => `${count} selected`,
  selectAll: "Select all rows",
  select: (name) => `Select ${name}`,
  page: "Page",
  of: (pages) => `of ${pages}`,
  previous: "Previous page",
  next: "Next page",
  width: (header) => `Width of ${header}`,
  nothing: "Nothing matches",
  failed: "Some rows didn't load",
  retry: "Try again",
  loading: "Loading",
};

function written(value: string | number, locale: string): string {
  if (typeof value === "number") return value.toLocaleString(locale);
  const day = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return value;
  return day.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** What a filter says after its column's name. */
export function saidBy<Row>(
  filter: DataTableFilter,
  column: DataTableColumn<Row>,
  labels: DataTableLabels,
  locale: string,
): string {
  if (filter.kind === "text") return `“${filter.text.trim()}”`;
  if (filter.kind === "choice") {
    const names = filter.values.map((value) => column.options?.find((o) => o.value === value)?.label ?? value);
    return names.length > 2 ? labels.others(names[0], names.length - 1) : names.join(", ");
  }
  const [from, to] = [filter.from, filter.to].map((end) => (end === undefined ? undefined : written(end, locale)));
  if (from !== undefined && to !== undefined) return labels.between(from, to);
  return from !== undefined ? labels.least(from) : to !== undefined ? labels.most(to) : "";
}
