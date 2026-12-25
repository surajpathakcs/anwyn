import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSaves, type Marks } from "./saves";
import type { GridChange, GridValue } from "./types";

interface Sent {
  changes: readonly GridChange[];
  ok: () => Promise<void>;
  no: (why?: string) => Promise<void>;
}

const settled = (): Promise<void> => new Promise((done) => setImmediate(done));

/** An app whose rows change when the server has said yes, as most do. */
function app(start: Record<string, GridValue>, { sync = false, lags = false } = {}) {
  const rows = new Map(Object.entries(start).map(([key, may]) => [key, { may }]));
  const sent: Sent[] = [];
  const refused: string[] = [];
  let marks: Marks = new Map();
  const saves = createSaves();
  const apply = (changes: readonly GridChange[]): void => {
    for (const { key, to } of changes) if (rows.has(key)) rows.set(key, { may: to });
  };
  saves.connect({
    base: (key) => rows.get(key)?.may,
    row: (key) => rows.get(key),
    open: () => true,
    why: (error) => (error instanceof Error ? error.message : ""),
    changed: (next) => (marks = next),
    refused: (cells, reason) => refused.push(`${cells.map((cell) => cell.key).join()}: ${reason}`),
    send(changes) {
      if (sync) {
        sent.push({ changes, ok: settled, no: settled });
        apply(changes);
        return undefined;
      }
      return new Promise((yes, no) => {
        sent.push({
          changes,
          ok: () => {
            if (!lags) apply(changes);
            yes(undefined);
            return settled();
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
  return { rows, saves, sent, refused, put, see, mark, apply, size: () => marks.size };
}
const change = (from: GridValue, to: GridValue, key = "a") => ({ key, column: "may", from, to });

describe("saving", () => {
  it("shows a change at once, marked until it's saved, and sends nothing for no change", async () => {
    const { put, see, mark, sent, size } = app({ a: 1 });
    assert.equal(put(1), 0);
    put(2);
    assert.deepEqual([see(), mark()?.saving, sent[0].changes], [2, true, [change(1, 2)]]);
    await sent[0].ok();
    assert.deepEqual([see(), size(), sent.length], [2, 0, 1]);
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

  it("goes on showing what's saved until the app's row changes", async () => {
    const { put, see, sent, rows, mark } = app({ a: 1 }, { lags: true });
    put(2);
    await sent[0].ok();
    assert.deepEqual([see(), mark()?.saving], [2, undefined]);
    rows.set("a", { may: 9 });
    assert.equal(see(), 9);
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
    const quiet = { base: () => 1, row: () => 1, open: () => true, why: String, changed: () => undefined };
    bad.connect({ ...quiet, refused: (_, reason) => said.push(reason), send });
    bad.commit([{ key: "a", column: "b", to: 2 }]);
    assert.deepEqual([bad.shown("a", "b"), said], [1, ["Error: no"]]);
  });

  it("doesn't wait for ever, and sends what waits when it goes away", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { put, sent, saves } = app({ a: 1 });
    put(2);
    put(3);
    t.mock.timers.tick(15_000);
    assert.equal(sent.length, 2);
    put(4);
    saves.flush();
    assert.deepEqual(sent[2].changes, [change(3, 4)]);
  });

  it("survives a row that goes while it's saving", async () => {
    const { put, see, rows, sent, mark, refused } = app({ a: 1 });
    put(2);
    rows.delete("a");
    await sent[0].no();
    assert.deepEqual([see(), mark(), refused.length], [undefined, undefined, 1]);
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
    assert.equal(saves.undo()?.length, 2);
    assert.deepEqual(sent[1].changes, [change(2, 1), change(6, 5, "b")]);
    await sent[1].ok();
    assert.equal(saves.redo()?.length, 2);
    assert.deepEqual([see(), saves.undo()?.length, saves.undo()], [2, 2, null]);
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
});
