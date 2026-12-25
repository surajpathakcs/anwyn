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
  assert.equal(store.current(first)?.options.title, "a");
  assert.equal(store.current(second), undefined);
  store.answer(store.current(first)?.id ?? 0, true);
  assert.equal(await a, true);
  assert.equal(store.current(first)?.options.title, "b");
  store.answer(store.current(first)?.id ?? 0, false);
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
