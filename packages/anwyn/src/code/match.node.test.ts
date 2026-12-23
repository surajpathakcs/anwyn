import assert from "node:assert/strict";
import { it } from "node:test";
import { matchLines, worthMoving } from "./match";

const run = (before: string, after: string): number[] => matchLines(before.split("|"), after.split("|"));

it("matchLines follows inserts and deletes", () => {
  assert.deepEqual(run("a|b|c", "a|x|b|c"), [0, -1, 1, 2]);
  assert.deepEqual(run("a|b|c", "a|c"), [0, 2]);
  assert.deepEqual(run("a|b", "a|b"), [0, 1]);
  assert.deepEqual(run("a", "b"), [-1]);
});

it("matchLines never crosses over, even for a moved block", () => {
  assert.deepEqual(run("a|b|c|d|e", "d|e|a|b|c"), [-1, -1, 0, 1, 2]);
});

it("matchLines pairs repeated lines in order", () => {
  assert.deepEqual(run("}|x|}", "}|y|}|}"), [0, -1, -1, 2]);
});

it("matchLines still knows a line that was indented", () => {
  assert.deepEqual(run("<a>|<b />|</a>", "<a>|<p>|  <b />|</p>|</a>"), [0, -1, 1, -1, 2]);
});

it("matchLines moves a blank line only with its neighbour", () => {
  assert.deepEqual(run("a||b", "a||x|b"), [0, 1, -1, 2]);
  assert.deepEqual(run("a|b||c", "a||x|y"), [0, -1, -1, -1]);
  assert.deepEqual(run("a|x||b", "y||b"), [-1, 2, 3]);
  assert.deepEqual(run("|", "|"), [0, 1]);
});

it("matchLines stays strictly increasing on noise, and is quick at 400 lines", () => {
  let seed = 1;
  const next = (): number => (seed = (seed * 48271) % 2147483647);
  const pool = ["", "  ", "a", "  a", "b", "}", "c"];
  const make = (size: number): string[] => Array.from({ length: size }, () => pool[next() % pool.length] ?? "");
  for (let n = 0; n < 300; n++) {
    const from = matchLines(make(next() % 15), make(next() % 15)).filter((i) => i >= 0);
    assert.ok(from.every((i, k) => k === 0 || i > (from[k - 1] ?? -1)));
  }
  const a = make(400);
  const b = make(400);
  // This process's own work, so a busy machine doesn't count.
  const start = process.cpuUsage();
  matchLines(a, b);
  assert.ok(process.cpuUsage(start).user / 1000 < 50);
});

it("worthMoving says no to nothing, too much and too different", () => {
  const worth = (a: string[], b: string[]): boolean => worthMoving(a, b, matchLines(a, b));
  assert.equal(worth(["a", "b"], ["a", "c"]), true);
  assert.equal(worth(["a"], ["a"]), false);
  assert.equal(worth(["a", "b", "c", "d"], ["a", "x", "y", "z"]), false);
  const long = Array.from({ length: 401 }, (_, i) => String(i));
  assert.equal(worth(long, [...long, "z"]), false);
});
