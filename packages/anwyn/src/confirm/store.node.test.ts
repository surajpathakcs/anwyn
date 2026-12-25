import assert from "node:assert/strict";
import { it } from "node:test";
import { createStore } from "./store";

const tick = (): Promise<void> => new Promise((done) => setTimeout(done));

it("asks one at a time, of the first asker only", async () => {
  const store = createStore();
  const first = {};
  const second = {};
  store.hold(first);
  store.hold(second);
  const a = store.ask({ title: "a" });
  const b = store.ask({ title: "b" });
  assert.equal(store.shown(first)[0]?.options.title, "a");
  assert.equal(store.shown(second).length, 0);
  store.answer(store.shown(first)[0]?.id ?? 0, true);
  assert.equal(await a, true);
  assert.equal(store.shown(first)[0]?.options.title, "b");
  store.answer(store.shown(first)[0]?.id ?? 0, false);
  assert.equal(await b, false);
});

it("says no only once nobody is left to ask, not when one steps out and back", async () => {
  const store = createStore();
  const asker = {};
  let leave = store.hold(asker);
  let said: boolean | null = null;
  void store.ask({ title: "a" }).then((yes) => (said = yes));
  leave();
  leave = store.hold(asker);
  await tick();
  assert.equal(said, null);
  leave();
  await tick();
  assert.equal(said, false);
});

it("puts one asked during a yes on top, and then goes back", async () => {
  const store = createStore();
  const asker = {};
  store.hold(asker);
  const titles = (): string[] => store.shown(asker).map((request) => request.options.title);
  const id = (at: number): number => store.shown(asker)[at]?.id ?? 0;
  void store.ask({ title: "outer" });
  void store.ask({ title: "later" });
  store.busy(id(0), true);
  const inner = store.ask({ title: "inner" });
  assert.deepEqual(titles(), ["outer", "inner"]);
  store.answer(id(1), true);
  assert.equal(await inner, true);
  assert.deepEqual(titles(), ["outer"]);
  // Left unanswered by the one that asked it, it comes before what was only waiting.
  void store.ask({ title: "orphan" });
  store.answer(id(0), true);
  assert.deepEqual(titles(), ["orphan"]);
});
