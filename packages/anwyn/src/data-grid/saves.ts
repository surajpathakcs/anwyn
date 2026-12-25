// What has been changed and is on its way to the app: shown at once, and put back if it's refused. No React, no DOM.
//
// A cell has one save under way at a time. A newer change of it waits its turn, so an old answer that comes late can
// never undo a new one, neither here nor on the server. What's still waiting is sent when the grid goes away.
import { createHistory, type Done, type Entry } from "./history";
import type { GridChange, GridValue } from "./types";
import { cellId, same } from "./values";

/** A save that hasn't answered for this long (ms) no longer holds up the next. */
export const PATIENCE = 15_000;

export interface Aim {
  key: string;
  column: string;
  to: GridValue;
}

/** A value that didn't go in, kept so that nothing typed is lost. */
export interface Refusal {
  value: GridValue;
  /** As it was typed, if it couldn't be read. */
  text?: string;
  reason: string;
  /** The act it was sent with, if it was. */
  act?: number;
}

export interface Mark {
  /** Shown instead of the row's own value. */
  over?: { to: GridValue; saved: boolean; seen: unknown };
  saving?: boolean;
  refused?: Refusal;
}

export type RowMarks = Readonly<Partial<Record<string, Mark>>>;
/** By row, then by column. A row's own part changes only when something in it does. */
export type Marks = ReadonlyMap<string, RowMarks>;

export interface Host {
  /** What the app's own row holds. Undefined for a cell that isn't there. */
  base: (key: string, column: string) => GridValue | undefined;
  row: (key: string) => unknown;
  /** Whether it can be changed, for undoing. */
  open: (key: string, column: string) => boolean;
  send: (changes: readonly GridChange[]) => unknown;
  /** Puts an error into words. */
  why: (error: unknown) => string;
  changed: (marks: Marks) => void;
  refused: (cells: readonly Aim[], reason: string) => void;
}

interface Write extends Done {
  id: string;
  /** What the row held when it was sent. */
  base: GridValue;
  state: "waiting" | "sent" | "saved";
  seen: unknown;
}

type Way = "do" | "undo" | "redo";

interface Act {
  id: number;
  writes: Write[];
  entry: Entry;
  way: Way;
  overdue: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
}

const isPromise = (answer: unknown): answer is PromiseLike<unknown> =>
  typeof answer === "object" && answer !== null && "then" in answer && typeof answer.then === "function";

export type Saves = ReturnType<typeof createSaves>;

export function createSaves() {
  let host: Host | null = null;
  let marks: Marks = new Map();
  let count = 0;
  let waiting: Act[] = [];
  const history = createHistory();
  const queues = new Map<string, Write[]>();
  const refusals = new Map<string, Refusal>();
  /** The act that last had to do with an entry: an older one's answer no longer says where the entry belongs. */
  const last = new WeakMap<Entry, Act>();
  const dirty = new Map<string, Set<string>>();
  /** The rows changed from here, so that their new values aren't taken for news. */
  const ours = new Set<string>();

  const base = (key: string, column: string): GridValue | undefined => host?.base(key, column);
  const holds = (write: Write): boolean => write.state !== "saved" || host?.row(write.key) === write.seen;
  /** What's shown beneath the write at `index`. */
  const beneath = (queue: readonly Write[], index: number, key: string, column: string): GridValue | undefined => {
    const under = queue.slice(0, index).filter(holds).at(-1);
    return under ? under.to : base(key, column);
  };
  const shown = (key: string, column: string): GridValue | undefined => {
    if (base(key, column) === undefined) return undefined;
    const queue = queues.get(cellId(key, column)) ?? [];
    return beneath(queue, queue.length, key, column);
  };

  const touch = (key: string, column: string): void => {
    ours.add(key);
    const columns = dirty.get(key);
    if (columns) columns.add(column);
    else dirty.set(key, new Set([column]));
  };
  const tell = (): void => {
    if (dirty.size === 0) return;
    const next = new Map(marks);
    for (const [key, columns] of dirty) {
      const row = new Map(Object.entries(next.get(key) ?? {}));
      for (const column of columns) {
        const id = cellId(key, column);
        const top = queues.get(id)?.at(-1);
        const refused = refusals.get(id);
        if (!top && !refused) row.delete(column);
        else
          row.set(column, {
            ...(top ? { over: { to: top.to, saved: top.state === "saved", seen: top.seen } } : null),
            ...(top && top.state !== "saved" ? { saving: true } : null),
            ...(refused ? { refused } : null),
          });
      }
      if (row.size > 0) next.set(key, Object.fromEntries(row));
      else next.delete(key);
    }
    dirty.clear();
    marks = next;
    host?.changed(marks);
  };

  const drop = (write: Write): void => {
    const queue = queues.get(write.id)?.filter((one) => one !== write) ?? [];
    if (queue.length > 0) queues.set(write.id, queue);
    else queues.delete(write.id);
    touch(write.key, write.column);
  };

  const succeed = (act: Act): void => {
    for (const write of act.writes) {
      const now = base(write.key, write.column);
      // The app has already put it in its rows, or something else. If not, it's shown until the row is replaced.
      if (now === undefined || !same(now, write.base)) drop(write);
      else {
        write.state = "saved";
        write.seen = host?.row(write.key);
        touch(write.key, write.column);
      }
    }
    pump();
    tell();
  };

  const fail = (act: Act, error: unknown): void => {
    const lost: Aim[] = [];
    const reason = host?.why(error) ?? "";
    const { entry } = act;
    const latest = last.get(entry) === act;
    for (const write of act.writes) {
      const { id, key, column, to, from } = write;
      const queue = queues.get(id) ?? [];
      const newer = queue.indexOf(write) < queue.length - 1;
      drop(write);
      history.mend(entry, id, to, from);
      // What was typed since is what counts now.
      if (newer) {
        if (latest) entry.cells.delete(id);
        continue;
      }
      lost.push({ key, column, to });
      if (base(key, column) !== undefined) refusals.set(id, { value: to, reason, act: act.id });
    }
    if (latest) history.file(entry, act.way === "undo" ? "back" : "on");
    pump();
    tell();
    if (lost.length > 0) host?.refused(lost, reason);
  };

  const launch = (act: Act): void => {
    clearTimeout(act.timer);
    waiting = waiting.filter((one) => one !== act);
    // What it waited for may have come to nothing, and with that this too.
    act.writes = act.writes.filter((write) => {
      const queue = queues.get(write.id) ?? [];
      const from = beneath(queue, queue.indexOf(write), write.key, write.column);
      const now = base(write.key, write.column);
      if (from === undefined || now === undefined || same(from, write.to)) {
        drop(write);
        return false;
      }
      Object.assign(write, { from, base: now, state: "sent" });
      return true;
    });
    if (act.writes.length === 0) return;
    let answer: unknown;
    try {
      answer = host?.send(act.writes.map(({ key, column, from, to }) => ({ key, column, from, to })));
    } catch (error) {
      fail(act, error);
      return;
    }
    if (isPromise(answer))
      Promise.resolve(answer).then(
        () => succeed(act),
        (error: unknown) => fail(act, error),
      );
    // Without a promise the app's rows are the whole truth.
    else act.writes.forEach(drop);
  };

  const pump = (): void => {
    for (const act of [...waiting]) {
      const held = act.writes.some((write) => {
        const queue = queues.get(write.id) ?? [];
        return queue.slice(0, queue.indexOf(write)).some((one) => one.state !== "saved");
      });
      if (!held || act.overdue) launch(act);
      else
        act.timer ??= setTimeout(() => {
          act.overdue = true;
          pump();
          tell();
        }, PATIENCE);
    }
  };

  const begin = (cells: Map<string, Done>, way: Way, entry: Entry): void => {
    const writes = [...cells].map(([id, cell]): Write => ({
      ...cell,
      id,
      base: cell.from,
      state: "waiting",
      seen: undefined,
    }));
    const act: Act = { id: ++count, writes, entry, way, overdue: false, timer: undefined };
    last.set(entry, act);
    for (const write of writes) {
      queues.set(write.id, [...(queues.get(write.id) ?? []), write]);
      refusals.delete(write.id);
      touch(write.key, write.column);
    }
    waiting.push(act);
    pump();
    tell();
  };

  /** Only the cells that would change. */
  const real = (aims: readonly Aim[]): Map<string, Done> => {
    const cells = new Map<string, Done>();
    for (const { key, column, to } of aims) {
      const from = shown(key, column);
      const id = cellId(key, column);
      if (from === undefined) continue;
      if (!same(from, to)) cells.set(id, { key, column, from, to });
      else if (refusals.delete(id)) touch(key, column);
    }
    return cells;
  };

  const commit = (aims: readonly Aim[]): number => {
    const cells = real(aims);
    if (cells.size > 0) begin(cells, "do", history.add(cells));
    else tell();
    return cells.size;
  };

  /** Gives the cells that changed, or null when there's nothing left to go back to. */
  const travel = (way: "undo" | "redo"): readonly Done[] | null => {
    for (;;) {
      const entry = way === "undo" ? history.back() : history.on();
      if (!entry) return null;
      const aims = [...entry.cells.values()]
        .filter(({ key, column }) => host?.open(key, column))
        .map(({ key, column, from, to }) => ({ key, column, to: way === "undo" ? from : to }));
      const cells = real(aims);
      // Rows that are gone, or that hold this already: on to the one before.
      if (cells.size === 0) continue;
      begin(cells, way, entry);
      return [...cells.values()];
    }
  };

  return {
    /** What it asks and tells. Set again whenever that changes. */
    connect(next: Host): void {
      host = next;
    },
    commit,
    undo: () => travel("undo"),
    redo: () => travel("redo"),
    shown,
    ours,
    /** Keeps what couldn't be read, with the reason, in the cell it was meant for. */
    refuse(cells: readonly ({ key: string; column: string } & Refusal)[]): void {
      for (const { key, column, ...refusal } of cells) {
        refusals.set(cellId(key, column), refusal);
        touch(key, column);
      }
      tell();
    },
    forget(cells: readonly { key: string; column: string }[]): void {
      for (const { key, column } of cells) if (refusals.delete(cellId(key, column))) touch(key, column);
      tell();
    },
    /** Sends what one act was refused, again. */
    again(act: number): void {
      const aims: Aim[] = [];
      for (const [key, row] of marks)
        for (const [column, mark] of Object.entries(row))
          if (mark?.refused?.act === act) aims.push({ key, column, to: mark.refused.value });
      commit(aims);
    },
    /** The grid is going away: whatever waits is sent now. */
    flush(): void {
      for (const act of [...waiting]) launch(act);
      tell();
    },
  };
}
