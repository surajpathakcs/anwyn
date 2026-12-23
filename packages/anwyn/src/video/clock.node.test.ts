import assert from "node:assert/strict";
import { it } from "node:test";
import { partAt, partsOf, ratioOf, say, snap, write } from "./clock";
import { actFor } from "./keys";

it("writes times, as wide as the film's length", () => {
  assert.deepEqual([write(65), write(0), write(NaN), write(-3)], ["1:05", "0:00", "0:00", "0:00"]);
  assert.deepEqual([write(65, 900), write(3729, 3729), write(65, 3729)], ["01:05", "1:02:09", "0:01:05"]);
});

it("says times", () => {
  assert.equal(say(65), "1 minute 5 seconds");
  assert.equal(say(7201), "2 hours 1 second");
  assert.equal(say(0), "0 seconds");
});

it("cuts a film at its chapters, whatever their order", () => {
  const parts = partsOf(
    [
      { at: 48, title: "Sketch" },
      { at: 10, title: "Idea" },
      { at: 200, title: "Past the end" },
    ],
    100,
  );
  assert.deepEqual(parts, [
    { title: "", from: 0, to: 10 },
    { title: "Idea", from: 10, to: 48 },
    { title: "Sketch", from: 48, to: 100 },
  ]);
  assert.equal(partAt(parts, 48)?.title, "Sketch");
  assert.equal(partAt(parts, 47.9)?.title, "Idea");
  assert.deepEqual([snap(49, parts, 2), snap(52, parts, 2), snap(1, parts, 2)], [48, 52, 1]);
  assert.deepEqual(partsOf([], 0), [{ title: "", from: 0, to: 0 }]);
});

it("reads a shape, or takes the usual one", () => {
  assert.deepEqual([ratioOf("4 / 2"), ratioOf("1.5"), ratioOf("auto"), ratioOf("1 / 0")], [2, 1.5, 16 / 9, 16 / 9]);
});

it("knows its keys", () => {
  assert.deepEqual(actFor("K"), { do: "toggle" });
  assert.deepEqual(actFor("7"), { do: "go", to: 0.7 });
  assert.deepEqual(actFor("ArrowLeft"), { do: "skip", by: -5 });
  assert.deepEqual([actFor("Tab"), actFor("Escape"), actFor("constructor")], [undefined, undefined, undefined]);
});
