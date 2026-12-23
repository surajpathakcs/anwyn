import assert from "node:assert/strict";
import { it } from "node:test";
import { runs, wheels } from "./roll";

it("neighbours with the same year share it", () => {
  assert.deepEqual(runs(["a", "a", "b", "a", undefined, undefined]), [
    { year: "a", from: 0, length: 2 },
    { year: "b", from: 2, length: 1 },
    { year: "a", from: 3, length: 1 },
    { year: undefined, from: 4, length: 2 },
  ]);
  assert.deepEqual(runs([]), []);
});

it("a wheel moves one on only where its character changes", () => {
  const got = wheels(["2023", "2022", "2019"]);
  assert.ok(got);
  assert.deepEqual(
    got.map((wheel) => wheel.chars.join("")),
    ["2", "0", "21", "329"],
  );
  assert.deepEqual(got[2].at, [0, 0, 1]);
  assert.deepEqual(got[3].at, [0, 1, 2]);
  assert.ok(wheels(["v2.1", "v2.0"]));
});

it("what can't roll cross-fades", () => {
  for (const years of [["v2", "v10"], ["ab", "cd"], ["2020", ""], ["123456789"], []]) assert.equal(wheels(years), null);
});
