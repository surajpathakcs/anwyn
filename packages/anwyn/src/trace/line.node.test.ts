import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ALL, NONE, lineKey, sayTime, stepTime, wholeTime } from "./line";
import type { TraceState, TraceStep } from "./types";

const at = (seconds: number): Date => new Date(seconds * 1000);
const step = (id: string, state: TraceState, from?: number, to?: number): TraceStep => ({
  id,
  title: id,
  state,
  ...(from !== undefined && { from: at(from) }),
  ...(to !== undefined && { to: at(to) }),
});

describe("what the line is about", () => {
  it("is the one that asks, then the newest that runs, then the whole", () => {
    assert.equal(lineKey([], false), NONE);
    assert.equal(lineKey([step("a", "done"), step("b", "running"), step("c", "running")], false), "step:c");
    assert.equal(lineKey([step("a", "asking"), step("b", "running")], false), "step:a");
    assert.equal(lineKey([step("a", "done"), step("b", "failed")], false), ALL);
  });
  it("stays with the last one between two steps", () => {
    assert.equal(lineKey([step("a", "done"), step("b", "waiting")], false), "step:a");
    assert.equal(lineKey([step("a", "done")], true), "step:a");
    assert.equal(lineKey([step("a", "waiting"), step("b", "waiting")], false), "step:a");
  });
});

describe("time", () => {
  it("runs from the first beginning to the last end", () => {
    const steps = [step("a", "done", 10, 14), step("b", "done", 11, 22), step("c", "done")];
    assert.equal(wholeTime(steps, false, null), 12_000);
    assert.equal(wholeTime(steps, true, null), null);
    assert.equal(wholeTime(steps, true, 40_000), 30_000);
    assert.equal(wholeTime([...steps, step("d", "asking", 22)], true, 40_000), null);
    assert.equal(wholeTime([step("a", "done")], false, null), null);
  });
  it("is never negative, nor made of a date that isn't one", () => {
    assert.equal(stepTime(step("a", "running", 50), 40_000), 0);
    assert.equal(stepTime({ ...step("a", "done"), from: new Date("x"), to: at(3) }, null), null);
    assert.equal(stepTime(step("a", "failed", 1), 40_000), null);
  });
  it("is said in the words of a clock", () => {
    assert.deepEqual([0, 420, 960, 12_900, 120_000, 125_000, 3_840_000].map(sayTime), [
      "0.1 s",
      "0.4 s",
      "1 s",
      "12 s",
      "2 min",
      "2 min 5 s",
      "1 h 4 min",
    ]);
  });
});
