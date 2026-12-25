import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Marks } from "./board";
import { isSaving } from "./cell";
import { createSaves } from "./saves";
import type { GridChange, GridValue } from "./types";

interface Sent {
  changes: readonly GridChange[];
  /** `made`: what the app puts in its rows, if not what it was given. */
  ok: (made?: readonly GridChange[]) => Promise<void>;
  no: (why?: string) => Promise<void>;
}

const settled = (): Promise<void> => new Promise((done) => setImmediate(done));

/** An app whose rows change when the server has said yes, as most do. */
function app(start: Record<string, GridValue>, { sync = false } = {}) {
  const rows = new Map(Object.entries(start).map(([key, may]) => [key, { may }]));
  const sent: Sent[] = [];
  const refused: string[] = [];
  let marks: Marks = new Map();
  let unsaved = false;
  const locked = new Set<string>();
  const saves = createSaves();
  const apply = (changes: readonly GridChange[]): void => {
    for (const { key, to } of changes) if (rows.has(key)) rows.set(key, { may: to });
  };
  saves.connect({
    base: (key) => rows.get(key)?.may,
    open: (key) => !locked.has(key),
    unsaved: (is) => (unsaved = is),
    why: (error) => (error instanceof Error ? error.message : ""),
    changed: (next) => (marks = next),
    refused: (cells, reason, away) =>
      refused.push(`${cells.map((cell) => cell.key).join()}${away ? " (away)" : ""}: ${reason}`),
    send(changes) {
      if (sync) {
        sent.push({ changes, ok: settled, no: settled });
        apply(changes);
        return undefined;
      }
      return new Promise((yes, no) => {
        sent.push({
          changes,
          ok: (made = changes) => {
            apply(made);
            yes(undefined);
            return settled().then(() => saves.land());
          },
          no: (why = "Offline") => {
            no(new Error(why));
            return settled();
          },
        });
      });
    },
  });
  const put = (to: GridValue, key = "a"): number => saves.commit([{ key, column: "may", to }]);
  const see = (key = "a") => saves.shown(key, "may");
  const mark = (key = "a") => marks.get(key)?.may;
  const saving = (key = "a") => isSaving(mark(key));
  return {
    rows,
    saves,
    sent,
    refused,
    locked,
    put,
    see,
    mark,
    saving,
    apply,
    isUnsaved: () => unsaved,
    size: () => marks.size,
  };
}
const change = (from: GridValue, to: GridValue, key = "a") => ({ key, column: "may", from, to });

describe("saving", () => {
  it("shows a change at once, marked until it's saved, and sends nothing for no change", async () => {
    const { put, see, saving, sent, size, isUnsaved } = app({ a: 1 });
    assert.equal(put(1), 0);
    put(2);
    assert.deepEqual([see(), saving(), isUnsaved(), sent[0].changes], [2, true, true, [change(1, 2)]]);
    await sent[0].ok();
    assert.deepEqual([see(), size(), isUnsaved(), sent.length], [2, 0, false, 1]);
  });

  it("puts a refused one back with the reason and what was typed", async () => {
    const { put, see, mark, sent, refused, saves } = app({ a: 1 });
    put(2);
    await sent[0].no("Too low");
    assert.deepEqual([see(), mark()?.refused?.value, mark()?.refused?.reason], [1, 2, "Too low"]);
    assert.deepEqual(refused, ["a: Too low"]);
    saves.again(mark()?.refused?.act ?? -1);
    assert.deepEqual([see(), mark()?.refused, sent[1].changes], [2, undefined, [change(1, 2)]]);
  });

  it("keeps a newer change of the same cell when the older is refused, and sends it from what's true", async () => {
    const { put, see, mark, sent, refused, saves } = app({ a: 1 });
    put(2);
    put(3);
    assert.equal(sent.length, 1); // one at a time for a cell
    await sent[0].no();
    assert.deepEqual([see(), mark()?.refused, refused.length], [3, undefined, 0]);
    assert.deepEqual(sent[1].changes, [change(1, 3)]);
    await sent[1].ok();
    saves.undo();
    assert.deepEqual(sent[2].changes, [change(3, 1)]); // never to the 2 that was refused
  });

  it("goes back to the older change when the newer is refused", async () => {
    const { put, see, sent } = app({ a: 1 });
    put(2);
    put(3);
    await sent[0].ok();
    await sent[1].no();
    assert.equal(see(), 2);
  });

  it("shows the app's rows once it's saved, whatever they hold", async () => {
    const { put, see, sent, rows } = app({ a: 1 });
    put(2);
    await sent[0].ok();
    rows.set("a", { may: 1 });
    assert.equal(see(), 1); // an older row, back again
    put(500);
    rows.set("a", { may: 1 }); // the server kept what it had, and said so before it answered
    assert.equal(see(), 500);
    await sent[1].ok([]);
    assert.equal(see(), 1);
  });

  it("takes an answer that isn't a promise as done, and an error as a no", () => {
    const { put, see, saves, sent } = app({ a: 1 }, { sync: true });
    put(2);
    assert.equal(see(), 2);
    saves.undo();
    saves.redo();
    assert.deepEqual(sent.map(({ changes }) => changes[0].to), [2, 1, 2]); // prettier-ignore
    const bad = createSaves();
    const said: string[] = [];
    const send = () => {
      throw new Error("no");
    };
    const quiet = { base: () => 1, open: () => true, why: String, changed: () => undefined, unsaved: () => undefined };
    bad.connect({ ...quiet, refused: (_, reason) => said.push(reason), send });
    bad.commit([{ key: "a", column: "b", to: 2 }]);
    assert.deepEqual([bad.shown("a", "b"), said], [1, ["Error: no"]]);
  });

  it("sends the next after 15 seconds, and then the late answer changes nothing", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    for (const answer of ["ok", "no", "none"] as const) {
      const { put, see, sent, saves, size, isUnsaved, saving } = app({ a: 1 });
      put(2);
      put(3);
      put(4);
      t.mock.timers.tick(15_000);
      assert.deepEqual(sent.map(({ changes }) => changes), [[change(1, 2)], [change(2, 3)]]); // prettier-ignore
      await sent[1].ok();
      await sent[2].ok();
      assert.deepEqual([see(), saving(), isUnsaved()], [4, false, true], answer);
      if (answer === "none") {
        saves.leave(true); // off the page, it isn't waited for any more
        assert.equal(isUnsaved(), false);
        continue;
      }
      await (answer === "ok" ? sent[0].ok([]) : sent[0].no());
      assert.deepEqual([see(), size(), isUnsaved()], [4, 0, false], answer);
      saves.undo();
      assert.deepEqual(sent[3].changes, [change(4, 3)]);
    }
  });

  it("sends what waits when the grid goes, in its turn, and at once when the page does", async () => {
    const one = app({ a: 1 });
    one.put(2);
    one.put(3);
    one.saves.leave(true);
    assert.deepEqual([one.sent.length, one.isUnsaved()], [1, true]);
    await one.sent[0].ok();
    assert.deepEqual(one.sent[1].changes, [change(2, 3)]);
    one.put(4);
    one.saves.flush();
    assert.deepEqual(one.sent[2].changes, [change(3, 4)]);
    const two = app({ a: 1 });
    [2, 3, 4].forEach((to) => two.put(to));
    two.saves.flush();
    assert.deepEqual(two.sent.map(({ changes }) => changes[0].to), [2, 3, 4]); // prettier-ignore
  });

  it("sends what waits though its row is away, and marks a refusal when it's back", async () => {
    const { put, see, rows, sent, mark, refused } = app({ a: 1 });
    put(2);
    put(3);
    rows.delete("a");
    await sent[0].ok();
    assert.deepEqual(sent[1].changes, [change(2, 3)]);
    await sent[1].no();
    assert.deepEqual([see(), refused], [undefined, ["a (away): Offline"]]);
    rows.set("a", { may: 2 });
    assert.deepEqual([see(), mark()?.refused?.value], [2, 3]);
  });

  it("holds an act back until every cell of it is free, and one act never overtakes another", async () => {
    const { put, saves, sent } = app({ a: 1, b: 1 });
    put(2);
    saves.commit(["a", "b"].map((key) => ({ key, column: "may", to: 3 })));
    put(4, "b");
    assert.equal(sent.length, 1);
    await sent[0].ok();
    assert.deepEqual(sent[1].changes, [change(2, 3), change(1, 3, "b")]);
    await sent[1].no();
    assert.deepEqual(sent[2].changes, [change(1, 4, "b")]);
  });
});

describe("undoing", () => {
  it("takes back a whole act", async () => {
    const { saves, sent, see } = app({ a: 1, b: 5 });
    const both = [
      { key: "a", column: "may", to: 2 },
      { key: "b", column: "may", to: 6 },
    ];
    saves.commit(both);
    await sent[0].ok();
    assert.equal(saves.undo()?.done.length, 2);
    assert.deepEqual(sent[1].changes, [change(2, 1), change(6, 5, "b")]);
    await sent[1].ok();
    assert.equal(saves.redo()?.done.length, 2);
    assert.deepEqual([see(), saves.undo()?.done.length, saves.undo()], [2, 2, null]);
  });

  it("while it's saving waits for the answer, and sends nothing if that was no", async () => {
    const { put, saves, sent, see, mark, refused } = app({ a: 1 });
    put(2);
    saves.undo();
    assert.deepEqual([see(), sent.length], [1, 1]);
    await sent[0].no();
    assert.deepEqual([see(), sent.length, mark(), refused.length], [1, 1, undefined, 0]);
  });

  it("while it's saving sends the reverse once it's saved", async () => {
    const { put, saves, sent, see } = app({ a: 1 });
    put(2);
    saves.undo();
    await sent[0].ok();
    assert.deepEqual([see(), sent[1].changes], [1, [change(2, 1)]]);
    await sent[1].no();
    assert.equal(see(), 2);
    saves.undo(); // refused, so it can be tried again
    assert.deepEqual(sent[2].changes, [change(2, 1)]);
  });

  it("steps over what was refused, and redo tries that again", async () => {
    const { put, saves, sent } = app({ a: 1, b: 5 });
    put(6, "b");
    await sent[0].ok();
    put(2);
    await sent[1].no();
    saves.redo();
    assert.deepEqual(sent[2].changes, [change(1, 2)]);
    await sent[2].no();
    saves.undo();
    assert.deepEqual(sent[3].changes, [change(6, 5, "b")]);
  });

  it("stops at what it can't reach, and keeps it", () => {
    const { put, saves, sent, rows, locked } = app({ a: 1, b: 5 }, { sync: true });
    put(2);
    put(6, "b");
    const row = rows.get("b");
    rows.delete("b");
    assert.deepEqual([saves.undo()?.stopped, saves.undo()?.stopped, sent.length], [true, true, 2]);
    if (row) rows.set("b", row);
    locked.add("b");
    assert.equal(saves.undo()?.stopped, true);
    locked.clear();
    saves.undo();
    saves.undo();
    assert.deepEqual([sent[2].changes, sent[3].changes], [[change(6, 5, "b")], [change(2, 1)]]);
  });

  it("leaves alone what has changed since, and says how many", () => {
    const { put, saves, sent, rows } = app({ a: 1, b: 5 }, { sync: true });
    put(0);
    saves.commit(["a", "b"].map((key) => ({ key, column: "may", to: 9 })));
    rows.set("a", { may: 99 });
    const trip = saves.undo();
    assert.deepEqual([trip?.left, sent[2].changes], [1, [change(9, 5, "b")]]);
    assert.deepEqual([saves.undo(), sent.length], [{ done: [], left: 1, stopped: false }, 3]);
    saves.redo();
    assert.deepEqual(sent[3].changes, [change(5, 9, "b")]);
  });

  it("goes by what the app made of it", async () => {
    const { put, saves, sent, rows } = app({ a: 1 });
    put(2.345);
    await sent[0].ok([change(1, 2.35)]);
    assert.equal(rows.get("a")?.may, 2.35);
    saves.undo();
    assert.deepEqual(sent[1].changes, [change(2.35, 1)]);
  });
});

/** The same numbers each time. */
function dice(seed: number): (sides: number) => number {
  let n = seed;
  return (sides) => {
    n = (n * 1103515245 + 12345) % 2147483648;
    return Math.floor((n / 2147483648) * sides);
  };
}

describe("any story, in any order", () => {
  it("never loses an edit, never sends two at once, and shows the app's row unless one is under way", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    for (let seed = 1; seed <= 400; seed++) {
      const { put, see, mark, saving, saves, sent, rows, isUnsaved } = app({ a: 0, b: 0 });
      const roll = dice(seed);
      const story: string[] = [];
      const open = new Set<Sent>();
      const away = new Map<string, { may: GridValue }>();
      /** The last thing typed in each cell, unless something came after it. */
      const typed = new Map<string, number>();
      let [seen, slow] = [0, false];
      const look = (): void => {
        const why = `seed ${seed}: ${story.join(", ")}`;
        for (const one of sent.slice(seen)) open.add(one);
        seen = sent.length;
        for (const key of ["a", "b"]) {
          const under = [...open].filter(({ changes }) => changes.some((c) => c.key === key));
          if (!slow) assert.ok(under.length <= 1, why);
          if (rows.has(key) && !saving(key)) assert.equal(see(key), rows.get(key)?.may, why);
          const last = typed.get(key);
          if (last === undefined || !rows.has(key)) continue;
          assert.ok(see(key) === last || mark(key)?.refused?.value === last, `${key} lost ${last}. ${why}`);
        }
      };
      const answer = async (one: Sent, yes: boolean): Promise<void> => {
        open.delete(one);
        for (const { key, to } of yes ? one.changes : []) {
          const row = away.get(key);
          if (row) row.may = to;
          // An answer that came too late puts an older value in the app's rows. That's the app's to know.
          if (slow) typed.delete(key);
        }
        await (yes ? one.ok() : one.no());
      };
      for (let step = 1; step <= 14; step++) {
        const key = roll(2) ? "a" : "b";
        const what = roll(9);
        if (what < 3) {
          const both = roll(3) === 0 && away.size === 0;
          const keys = both ? ["a", "b"] : [key];
          story.push(`${keys.join("+")}=${step}`);
          if (both) saves.commit(keys.map((one) => ({ key: one, column: "may", to: step })));
          else put(step, key);
          for (const one of keys) if (rows.has(one)) typed.set(one, step);
        } else if (what < 6 && open.size > 0) {
          const one = [...open][roll(open.size)];
          const yes = roll(3) > 0;
          story.push(`${one.changes.map((c) => `${c.key}=${String(c.to)}`).join("+")} ${yes ? "ok" : "no"}`);
          await answer(one, yes);
        } else if (what === 6) {
          const row = away.get(key) ?? rows.get(key);
          story.push(`${key} ${rows.has(key) ? "goes" : "comes"}`);
          if (!row) continue;
          if (rows.delete(key)) away.set(key, row);
          else if (away.delete(key)) rows.set(key, row);
        } else if (what === 7) {
          story.push("undo");
          for (const { key: one } of saves.undo()?.done ?? []) typed.delete(one);
        } else if (roll(4) === 0) {
          story.push("15 seconds");
          slow = open.size > 0;
          t.mock.timers.tick(15_000);
        }
        look();
      }
      while (open.size > 0) {
        for (const one of [...open]) await answer(one, true);
        look();
      }
      assert.equal(isUnsaved(), false, `seed ${seed}: ${story.join(", ")}`);
    }
  });
});
