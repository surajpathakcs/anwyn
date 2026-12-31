// What the grid knows: its rows by key, what's selected, what's being typed, and what's on its way to the app.
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useDayWords } from "../internal/day-context";
import { warnOnce } from "../internal/dev";
import { useIsoLayoutEffect } from "../internal/ref";
import { canEdit, columnsOf, valueIn } from "./columns";
import { LABELS } from "./labels";
import { guardLeaving } from "./leaving";
import { carryLine, cellAt, rectOf, type Range, type Rect } from "./range";
import { readerOf } from "./read";
import type { Marks } from "./board";
import { createSaves } from "./saves";
import type { DataGridProps } from "./types";

/** A cell being typed in, kept by its names, so its row may move. */
export interface Editing {
  key: string;
  column: string;
  text: string;
  /** What it opened with. Null if that's worth sending again. */
  start: string | null;
  /** Typing over a cell: the arrows go on to the next. Not so when it was opened to be edited. */
  over: boolean;
  /** The choice that's marked, or -1. */
  pick: number;
  /** Something was typed or picked. */
  touched: boolean;
  typed: boolean;
  /** Why it can't go in. */
  reason?: string;
}

interface Places {
  keys: readonly string[];
  index: ReadonlyMap<string, number>;
  /** Keys that more than one row has. Nobody can say which of them is meant, so they can't be changed. */
  doubled: ReadonlySet<string>;
}

const alike = (a: readonly string[], b: readonly string[]): boolean =>
  a === b || (a.length === b.length && a.every((one, i) => one === b[i]));
const indexOf = (keys: readonly string[]): ReadonlyMap<string, number> => new Map(keys.map((key, i) => [key, i]));

function placesOf<Row>(rows: readonly Row[], keyOf: (row: Row) => string): Places {
  const keys = rows.map(keyOf);
  const index = indexOf(keys);
  if (index.size === keys.length) return { keys, index, doubled: new Set() };
  warnOnce("data-grid-keys", "DataGrid: two rows have the same key, so they can't be edited. Each needs its own.");
  return { keys, index, doubled: new Set(keys.filter((key, i) => index.get(key) !== i)) };
}

type Asked<Row> = Pick<DataGridProps<Row>, "columns" | "rows" | "onChange" | "locale" | "labels"> & {
  keyOf: (row: Row) => string;
};
export type Grid<Row> = ReturnType<typeof useGrid<Row>>;

export function useGrid<Row>(props: Asked<Row>, scroller: RefObject<HTMLDivElement | null>) {
  const { rows, keyOf, onChange, labels } = props;
  const { locale, words } = useDayWords(props.locale, undefined);
  const say = useMemo(() => ({ ...LABELS, ...labels }), [labels]);
  const reader = useMemo(() => readerOf(locale, words, say), [locale, words, say]);
  const columns = useMemo(() => columnsOf(props.columns), [props.columns]);
  const ids = useMemo(() => columns.map((column) => column.id), [columns]);
  const places = useMemo(() => placesOf(rows, keyOf), [rows, keyOf]);

  const [range, setRange] = useState<Range | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  /** `loud`: to be seen as well as heard. */
  const [said, setSaid] = useState({ text: "", loud: false });
  const [dash, setDash] = useState<Rect | null>(null);
  const [marks, setMarks] = useState<Marks>(() => new Map());
  const [saves] = useState(createSaves);
  const [leaving] = useState(() => guardLeaving(() => saves.flush()));

  // Rows that come and go under a selection. With none at all it waits: they're often back in a moment.
  const [seen, setSeen] = useState({ keys: places.keys, ids });
  if (rows.length > 0 && columns.length > 0 && !(alike(seen.keys, places.keys) && alike(seen.ids, ids))) {
    setSeen({ keys: places.keys, ids });
    setDash(null);
    if (range)
      setRange({
        row: carryLine(range.row, seen.keys, places.index),
        col: carryLine(range.col, seen.ids, indexOf(ids)),
      });
    if (editing && !(places.index.has(editing.key) && ids.includes(editing.column))) {
      setEditing(null);
      setSaid({ text: say.gone(editing.touched ? editing.text : ""), loud: true });
    }
  }

  const latest = { rows, places, columns, range, editing, marks, say, reader, onChange };
  const now = useRef(latest);
  useIsoLayoutEffect(() => {
    now.current = latest;
  });
  /** The keys are ours: whatever is redrawn, the cell gets them back. */
  const inside = useRef(false);
  /** The end of the selection is to be brought into view. */
  const reveal = useRef(false);

  useIsoLayoutEffect(() => {
    const cell = (key: string, id: string) => {
      const { places, columns, rows } = now.current;
      const row = places.doubled.has(key) ? undefined : places.index.get(key);
      const column = columns.find((one) => one.id === id);
      return row === undefined || !column ? null : { row: rows[row], column };
    };
    saves.connect({
      base: (key, id) => {
        const at = cell(key, id);
        return at ? valueIn(at.column, at.row) : undefined;
      },
      open: (key, id) => {
        const at = cell(key, id);
        return at !== null && now.current.onChange !== undefined && canEdit(at.column, at.row);
      },
      send: (changes) => now.current.onChange?.(changes),
      why: (error) =>
        now.current.say.notSaved(error instanceof Error ? error.message : typeof error === "string" ? error : ""),
      changed: setMarks,
      // With its row away there's no mark to be seen yet.
      refused: (_, reason, away) => setSaid({ text: reason, loud: away }),
      unsaved: leaving,
    });
  }, [saves, now, leaving]);
  useEffect(() => {
    saves.leave(false);
    return () => saves.leave(true);
  }, [saves]);

  useIsoLayoutEffect(() => {
    // Rows were drawn before this ran, and have asked by now.
    saves.ours.clear();
    saves.land();
    const el = scroller.current;
    if (!el) return;
    if (inside.current) {
      const field = el.querySelector<HTMLElement>("[data-focus]") ?? el;
      if (field !== document.activeElement) {
        field.focus({ preventScroll: true });
        inside.current = true;
      }
    }
    if (!reveal.current || !range) return;
    reveal.current = false;
    const head = el.querySelector(`[data-row="${range.row.head}"] > [data-col="${range.col.head}"]`);
    if (head && "scrollIntoView" in head) head.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  /** The cell with the keys. */
  const at = {
    row: Math.min(range?.row.at ?? 0, rows.length - 1),
    col: Math.min(range?.col.at ?? 0, columns.length - 1),
  };
  const fits = range !== null && rows.length > 0 && columns.length > 0;
  return {
    ...{ rows, places, columns, range: fits ? range : null, at, editing, marks, said, dash, say, reader },
    ...{ now, saves, scroller, editable: onChange !== undefined },
    ...{ setRange, setEditing, setSaid, setDash },
    /** Whether the keys are the grid's to keep. */
    hasKeys: (): boolean => inside.current,
    keep: (on: boolean): void => {
      inside.current = on;
    },
    rect: fits ? rectOf(range) : null,
    /** Moves the selection and brings it into view. */
    select: (to: Range, show = true): void => {
      reveal.current = show;
      // What follows in the same event goes by it.
      now.current = { ...now.current, range: to };
      setRange(to);
    },
    /** What's selected as the last event left it. */
    current: (): Range => now.current.range ?? cellAt(0, 0),
    /** May this cell be changed? */
    open: (row: number, col: number): boolean => {
      const { rows, columns, places, onChange } = now.current;
      if (!onChange || !(row in rows && col in columns) || places.doubled.has(places.keys[row])) return false;
      return canEdit(columns[col], rows[row]);
    },
    valueAt: (row: number, col: number) => {
      const { rows, places, columns } = now.current;
      const [key, held] = [places.keys[row], valueIn(columns[col], rows[row])];
      return places.doubled.has(key) ? held : saves.over(key, columns[col].id, held);
    },
  };
}
