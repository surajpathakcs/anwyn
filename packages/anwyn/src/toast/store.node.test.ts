import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { arrange } from "./arrange";
import { createStore } from "./store";

describe("the messages", () => {
  it("come newest first, and one with a known id is changed in place", () => {
    const store = createStore();
    let told = 0;
    const stop = store.subscribe(() => told++);
    const first = store.show("Saving", { status: "busy" });
    store.show("Hello");
    assert.equal(store.show("Saved", { id: first, status: "done" }), first);
    assert.deepEqual(
      store.get().map(({ title, status, version }) => [title, status, version]),
      [
        ["Hello", "plain", 1],
        ["Saved", "done", 2],
      ],
    );
    stop();
    store.close();
    assert.equal(told, 3);
    assert.ok(store.get().every(({ leaving }) => leaving));
  });

  it("are only forgotten once they've been sent out, unless something new is said meanwhile", () => {
    const store = createStore();
    const id = store.show("One");
    store.drop(id);
    assert.equal(store.get().length, 1);
    store.close(id);
    store.show("One again", { id });
    store.drop(id);
    assert.equal(store.get()[0].title, "One again");
    store.close(id);
    store.drop(id);
    assert.equal(store.get().length, 0);
  });

  it("send the oldest out when there are too many, but never a busy one", () => {
    const store = createStore();
    store.show("Busy", { status: "busy" });
    for (const title of ["1", "2", "3", "4", "5"]) store.show(title);
    assert.deepEqual(
      store
        .get()
        .filter(({ leaving }) => leaving)
        .map(({ title }) => title),
      ["1"],
    );
  });
});

describe("laying them out", () => {
  it("stacks them as tall as the first, three deep", () => {
    const lies = arrange([60, 90, 40, 40], false);
    assert.deepEqual(
      lies.map(({ away, height, seen }) => [away, height, seen]),
      [
        [0, 60, true],
        [10, 60, true],
        [20, 60, true],
        [30, 60, false],
      ],
    );
    assert.ok(lies[0].scale > lies[1].scale && lies[1].scale > lies[2].scale);
  });
  it("spreads them out one above the other", () => {
    assert.deepEqual(
      arrange([60, 90, 40], true).map(({ away, height, scale }) => [away, height, scale]),
      [
        [0, 60, 1],
        [70, 90, 1],
        [170, 40, 1],
      ],
    );
  });
});
