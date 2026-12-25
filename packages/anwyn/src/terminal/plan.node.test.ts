import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextAfter, placeAt, planOf } from "./plan";
import type { TerminalStep } from "./types";

const steps: TerminalStep[] = [
  { run: "npm i anwyn" },
  { out: "added 1", after: 900 },
  { ask: "Sure?", answer: "👍🏽 yes" },
];

describe("the plan of a terminal", () => {
  it("types each letter after the last, not evenly, and the same way every time", () => {
    const [{ keys }] = planOf(steps);
    assert.equal(keys.length, 11);
    const gaps = keys.slice(1).map((key, i) => key - keys[i]);
    assert.ok(gaps.every((gap) => gap > 10 && gap < 200));
    assert.ok(new Set(gaps).size > 4);
    assert.deepEqual(planOf(steps), planOf(steps));
  });

  it("never takes long over a long command, or stumbles over an empty one", () => {
    const [{ keys }] = planOf([{ run: "x".repeat(900) }]);
    assert.ok((keys.at(-1) ?? 0) - keys[0] <= 2400);
    const empty = planOf([{ run: "" }, { out: null, after: -5 }]);
    assert.ok(empty.every(({ ends }) => Number.isFinite(ends)));
    assert.equal(nextAfter([], 0), null);
  });

  it("goes from change to change through all of it, in order, to the end", () => {
    const plan = planOf(steps);
    const seen: string[] = [];
    let ms: number | null = 0;
    let last = -1;
    while (ms !== null) {
      assert.ok(ms > last, "time goes on");
      last = ms;
      const { step, shows, typed } = placeAt(plan, ms);
      seen.push(`${step}${shows ? "+" : "-"}${typed}`);
      ms = nextAfter(plan, ms);
    }
    assert.equal(new Set(seen).size, seen.length, "each stop shows something new");
    assert.equal(seen[0], "0+0");
    assert.ok(seen.includes("0+11") && seen.includes("1-0") && seen.includes("2-0"));
    assert.equal(seen.at(-1), "3-0");
    assert.equal(placeAt(plan, Infinity).step, 3);
  });
});
