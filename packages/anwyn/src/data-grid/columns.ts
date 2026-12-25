// The columns in the order they're drawn, and how wide. Pure.
import type { CSSProperties } from "react";
import type { Kind } from "./read";
import type { GridColumn, GridKind, GridValue } from "./types";

const WIDTHS: Record<GridKind, number> = { text: 160, number: 96, date: 116, choice: 136, check: 72 };
export const LEAST = 40;
export const MOST = 800;

export interface Column<Row> extends Kind {
  id: string;
  header: string;
  align: "start" | "end";
  width: number;
  pinned: boolean;
  source: GridColumn<Row>;
}

/** The pinned ones first. The first of all is pinned unless it says it isn't. */
export function columnsOf<Row>(columns: readonly GridColumn<Row>[]): Column<Row>[] {
  const all = columns.map((source, i): Column<Row> => {
    const { id, header, kind = "text", options = [], align, width, pinned = i === 0 } = source;
    return {
      ...{ id, header, kind, options, pinned, source },
      align: align ?? (kind === "number" ? "end" : "start"),
      width: width ?? WIDTHS[kind],
    };
  });
  return [...all.filter((column) => column.pinned), ...all.filter((column) => !column.pinned)];
}

export function valueIn<Row>({ id, source }: Column<Row>, row: Row): GridValue {
  if (source.value) return source.value(row);
  const value: unknown = typeof row === "object" && row !== null ? Reflect.get(row, id) : null;
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value : null;
}

export function canEdit<Row>({ source: { editable = true } }: Column<Row>, row: Row): boolean {
  return typeof editable === "function" ? editable(row) : editable;
}

/** Everything the stylesheet needs to lay the cells out, so that a width changes without drawing a row again. */
export function tracksOf<Row>(
  columns: readonly Column<Row>[],
  widths: Readonly<Record<string, number>>,
): CSSProperties {
  const tracks = columns.map(({ id, width, pinned }) => {
    const rem = `${(widths[id] ?? width) / 16}rem`;
    return `min(${rem}, var(${pinned ? "--most" : "--room"}))`;
  });
  const pins = columns.filter((column) => column.pinned).length;
  const sum = (count: number): string => `calc(${["0px", ...tracks.slice(0, count)].join(" + ")})`;
  return {
    "--tracks": tracks.join(" "),
    "--wide": sum(tracks.length),
    "--pins": Math.max(1, pins),
    "--pinned": sum(pins),
    "--pinned-one": sum(Math.min(1, pins)),
    ...Object.fromEntries(tracks.slice(0, pins).map((_, i) => [`--pin-${i}`, sum(i)])),
  } as CSSProperties;
}
