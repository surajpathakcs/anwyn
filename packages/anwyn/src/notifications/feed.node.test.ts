import assert from "node:assert/strict";
import { it } from "node:test";
import { dayOf, entries, NOTHING, place, timeOf, timeWords } from "./feed";
import type { Notice } from "./types";
import { WORDS } from "./words";

const note = (id: string, hour: number, group?: string): Notice => ({
  id,
  title: id,
  at: new Date(2026, 4, 2, hour),
  group,
});
const ids = (list: readonly { notice: Notice }[]) => list.map(({ notice }) => notice.id);

it("lets everything in at first, then holds newcomers and the ones come again", () => {
  const first = place(NOTHING, [note("a", 9), note("b", 8)], true);
  assert.equal(first.waiting.size, 0);
  const held = place(first, [note("c", 10), note("a", 9), note("b", 11), note("old", 7)], true);
  assert.deepEqual([...held.waiting], ["c", "b"]);
  assert.equal(held.placed.get("b"), timeOf(note("b", 8).at));
  assert.ok(held.placed.has("old"));
  // While some wait, later ones join them.
  assert.ok(place(held, [note("a", 9), note("d", 12)], false).waiting.has("d"));
  // With everything gone there's nothing to keep still.
  assert.equal(place(first, [note("c", 10)], true).waiting.size, 0);
});

it("stacks a thread under its newest, spread when open", () => {
  const items = [note("a", 7, "t"), note("b", 8), note("c", 9, "t")];
  const { placed } = place(NOTHING, items, false);
  const shut = entries(items, placed, new Set(), new Set());
  assert.deepEqual(ids(shut), ["c", "b"]);
  assert.equal(shut[0]?.stack.length, 1);
  assert.deepEqual(ids(entries(items, placed, new Set(["t"]), new Set())), ["c", "a", "b"]);
  assert.deepEqual(ids(entries(items, placed, new Set(), new Set(["c"]))), ["c", "b", "a"]);
});

it("names days and times", () => {
  const now = new Date(2026, 4, 2, 12).getTime();
  assert.equal(dayOf(now - 3600e3, now, "en-GB", WORDS).word, "Today");
  assert.equal(dayOf(now - 864e5, now, "en-GB", WORDS).word, "Yesterday");
  assert.match(dayOf(now - 3 * 864e5, now, "en-GB", WORDS).word, /29 Apr/);
  assert.equal(timeWords(now - 5 * 60e3, now, "en-US"), "5 min. ago");
  assert.equal(timeWords(now + 60e3, now, "en-US"), "now");
  assert.equal(timeOf("nonsense"), 0);
  assert.equal(timeWords(0, now, "en-US"), "");
});
