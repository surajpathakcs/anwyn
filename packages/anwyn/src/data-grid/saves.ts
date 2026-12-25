// Sends each act to the app, a cell's edits one at a time and in order. No React, no DOM.
//
// A newer edit of a cell waits for the answer to the one before, so an old one that comes late can never undo it,
// neither here nor on the server. What's known of each cell is in cell.ts.
import { isFree, isPromise, type Act, type Aim, type Host, type Trip } from "./acts";
import { createBoard } from "./board";
import { edited, isSaving, launched, saved, shownIn, turnedDown, type Refusal } from "./cell";
import { cameTo, createHistory, turned, type Done, type Entry, type Way } from "./history";
import type { GridValue } from "./types";
import { cellId, same } from "./values";

/** A save that hasn't answered for this long (ms) no longer holds up the next. */
export const PATIENCE = 15_000;

export type Saves = ReturnType<typeof createSaves>;

export function createSaves() {
  let host: Host | null = null;
  let count = 0;
  let gone = false;
  let unsaved = false;
  let waiting: readonly Act[] = [];
  let landed: Act[] = [];
  const out = new Map<number, Act>();
  const board = createBoard();
  const { cells, change } = board;
  const history = createHistory();
  /** The act that last had to do with an entry: an older one's answer no longer says where the entry belongs. */
  const last = new WeakMap<Entry, Act>();

  const base = (key: string, column: string): GridValue | undefined => host?.base(key, column);
  /** Undefined for a cell that isn't there. */
  const shown = (key: string, column: string): GridValue | undefined => {
    const held = base(key, column);
    return held === undefined ? undefined : shownIn(cells.get(cellId(key, column)), held);
  };

  const tell = (): void => {
    // Once the grid is off the page, what never answers isn't waited for by the page either.
    const now = waiting.length > 0 || [...out.values()].some((act) => !(gone && act.late));
    if (now !== unsaved) {
      unsaved = now;
      host?.unsaved(now);
    }
    const next = board.draw();
    if (next) host?.changed(next);
  };

  const answered = (act: Act): void => {
    clearTimeout(act.timer);
    out.delete(act.id);
  };
  const accept = (act: Act): void => {
    answered(act);
    // One that has been overtaken has nothing to say about what its cells hold now.
    for (const [id, { key, column }] of act.sent) {
      const cell = cells.get(id);
      if (cell?.sent?.act !== act.id || cell.waiting.length > 0) act.sent.delete(id);
      change(key, column, (now) => saved(now, act.id));
    }
    landed.push(act);
    pump();
    tell();
  };

  const decline = (act: Act, error: unknown): void => {
    answered(act);
    const lost: Aim[] = [];
    const reason = host?.why(error) ?? "";
    const { entry } = act;
    const latest = last.get(entry) === act;
    let away = false;
    for (const [id, { key, column, from, to }] of act.sent) {
      const cell = cells.get(id);
      const held = base(key, column);
      const overtaken = cell?.sent?.act !== act.id;
      change(key, column, (now) => turnedDown(now, act.id, reason, held));
      history.mend(entry, id, to, overtaken || held === undefined ? from : held);
      if (overtaken || cell.waiting.length > 0) {
        if (latest) entry.cells.delete(id);
        continue;
      }
      lost.push({ key, column, to });
      away ||= held === undefined;
    }
    if (latest) history.file(entry, act.way === "undo" ? "back" : "on");
    pump();
    tell();
    if (lost.length > 0) host?.refused(lost, reason, away);
  };

  const launch = (act: Act): void => {
    waiting = waiting.filter((one) => one !== act);
    for (const { id, key, column } of act.cells) {
      const edit = cells.get(id)?.waiting.at(0);
      // It may have come to nothing with what it waited for.
      if (edit?.act !== act.id) continue;
      act.sent.set(id, { key, column, from: edit.from, to: edit.to });
      change(key, column, launched);
    }
    if (act.sent.size === 0) return;
    out.set(act.id, act);
    let answer: unknown;
    try {
      answer = host?.send([...act.sent.values()]);
    } catch (error) {
      decline(act, error);
      return;
    }
    // Without a promise it's done.
    if (!isPromise(answer)) {
      accept(act);
      return;
    }
    act.timer = setTimeout(() => {
      act.late = true;
      pump();
      tell();
    }, PATIENCE);
    Promise.resolve(answer).then(
      () => accept(act),
      (error: unknown) => decline(act, error),
    );
  };

  const pump = (): void => {
    const free = (act: Act): boolean => isFree(act, cells, out);
    for (let next = waiting.find(free); next; next = waiting.find(free)) launch(next);
  };

  const begin = (made: ReadonlyMap<string, Done>, way: Act["way"], entry: Entry): void => {
    const own = [...made].map(([id, { key, column }]) => ({ id, key, column }));
    const act: Act = { id: ++count, cells: own, sent: new Map(), entry, way, late: false };
    last.set(entry, act);
    for (const { key, column, from, to } of made.values())
      change(key, column, (cell) => edited(cell, { act: act.id, from, to }));
    waiting = [...waiting, act];
    pump();
    tell();
  };

  const drop = (key: string, column: string): void =>
    change(key, column, (cell) => (cell.refused ? { ...cell, refused: undefined } : cell));

  const commit = (aims: readonly Aim[]): number => {
    const made = new Map<string, Done>();
    for (const { key, column, to } of aims) {
      const from = shown(key, column);
      if (from === undefined) continue;
      if (same(from, to)) drop(key, column);
      else made.set(cellId(key, column), { key, column, from, to });
    }
    if (made.size > 0) begin(made, "do", history.add(made));
    else tell();
    return made.size;
  };

  /** Null when there's nothing left to go to. */
  const travel = (way: Way): Trip | null => {
    for (let entry = history.next(way); entry; entry = history.next(way)) {
      const all = [...entry.cells];
      if (!all.every(([, { key, column }]) => base(key, column) !== undefined && host?.open(key, column)))
        return { done: [], left: 0, stopped: true };
      const { made, left } = turned(entry, way, shown);
      history.file(entry, way === "undo" ? "on" : "back");
      if (made.size > 0) begin(made, way, entry);
      // One whose cells hold this already has nothing to show for it: on to the next.
      if (made.size + left > 0) return { done: [...made.values()], left, stopped: false };
    }
    return null;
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
    /** What a cell shows over a value of its row. */
    over: (key: string, column: string, held: GridValue): GridValue => shownIn(cells.get(cellId(key, column)), held),
    ours: board.ours,
    /**
     * The app's rows have been drawn since an answer. If it put in something of its own, such as a rounded price, that's
     * what the act came to, and undoing goes by it.
     */
    land(): void {
      const acts = landed;
      landed = [];
      for (const { entry, way, sent } of acts)
        for (const [id, { key, column }] of sent)
          if (!isSaving(cells.get(id))) cameTo(entry, way, id, base(key, column));
    },
    /** Keeps what couldn't be read, with the reason, in the cell it was meant for. */
    refuse(refused: readonly ({ key: string; column: string } & Refusal)[]): void {
      for (const { key, column, ...refusal } of refused) change(key, column, (cell) => ({ ...cell, refused: refusal }));
      tell();
    },
    forget(refused: readonly { key: string; column: string }[]): void {
      for (const { key, column } of refused) drop(key, column);
      tell();
    },
    /** Sends what one act was refused, again. */
    again: (act: number): void => void commit(board.refusedOf(act)),
    /** The page is closing: whatever waits is sent now. */
    flush(): void {
      // One may have gone with the answer to another.
      for (const act of waiting) if (waiting.includes(act)) launch(act);
      tell();
    },
    /** The grid is off the page, or on it again. What waits is still sent, each in its turn. */
    leave(is: boolean): void {
      gone = is;
      tell();
    },
  };
}
