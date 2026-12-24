import assert from "node:assert/strict";
import { it } from "node:test";
import { halve } from "./split";

const br = (item: unknown): boolean => item === null;

it("cuts at a break", () => {
  assert.deepEqual(halve(["The glen", null, "comes to you"], br), [["The glen"], ["comes to you"]]);
});

it("cuts words where the halves are most alike", () => {
  assert.deepEqual(halve(["The glen comes to you"], br), [["The glen"], ["comes to you"]]);
  assert.deepEqual(halve(["  Extraordinarily  so "], br), [["Extraordinarily"], ["so"]]);
});

it("leaves one word, nothing and markup whole", () => {
  assert.deepEqual(halve(["Glen"], br), [["Glen"], []]);
  assert.deepEqual(halve([], br), [[], []]);
  const em = { em: true };
  assert.deepEqual(halve<unknown>(["The ", em], br), [["The ", em], []]);
});
