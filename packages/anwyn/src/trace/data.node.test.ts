import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { brief, rowsOf } from "./data";

const lines = (input: unknown): string[] =>
  rowsOf(input).map(({ depth, name, value }) => `${" ".repeat(depth)}${name}${value && ` = ${value}`}`);

describe("data as lines", () => {
  it("shows names and values, one inside another", () => {
    assert.deepEqual(lines({ room: "Byre", days: ["Fri", "Sat"], guests: { adults: 2, dog: true }, extras: [] }), [
      "room = Byre",
      "days = Fri, Sat",
      "guests",
      " adults = 2",
      " dog = true",
      "extras = none",
    ]);
  });
  it("reads JSON in a string, and leaves half of one as it is", () => {
    assert.deepEqual(lines('{"room":"Byre"}'), ["room = Byre"]);
    assert.deepEqual(lines('{"room":"By'), []);
    assert.equal(brief('{"room":"By'), '{"room":"By');
  });
  it("survives circles, throwing getters and far too much", () => {
    const circle: Record<string, unknown> = { a: 1n };
    circle.self = circle;
    assert.ok(rowsOf(circle).length <= 41);
    const bad = {
      get x() {
        throw new Error("no");
      },
    };
    assert.deepEqual(lines(bad), ["x = …"]);
    assert.equal(lines(Array.from({ length: 900 }, (_, i) => i)).at(-1), "…");
    assert.equal(rowsOf(Array.from({ length: 900 }, (_, i) => i)).length, 41);
    const keys = rowsOf({ a: Array.from({ length: 90 }, () => ({ b: 1 })), c: 2 }).map(({ key }) => key);
    assert.equal(new Set(keys).size, keys.length);
  });
  it("starts with the first few on one line", () => {
    assert.equal(brief({ room: "Byre", nights: 2, guests: { adults: 2 } }), "room: Byre · nights: 2 · guests: …");
    assert.equal(brief(["Uig", "Mallaig"]), "Uig · Mallaig");
    assert.equal(brief("ferries to Harris"), "ferries to Harris");
    assert.ok(brief("x".repeat(999)).length <= 121);
  });
});
