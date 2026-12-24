import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inOrder, merge, pick } from "./judge";

describe("judge", () => {
  it("believes the earlier set, and drops empty messages", () => {
    assert.deepEqual(merge({ a: "one", b: "" }, undefined, { a: "two", b: "three", c: undefined }), {
      a: "one",
      b: "three",
    });
    assert.deepEqual(merge(), {});
  });

  it("keeps only the names asked for", () => {
    assert.deepEqual(pick({ a: "1", b: "2" }, new Set(["b", "c"])), { b: "2" });
  });

  it("orders by place in the form, with the nameless last", () => {
    assert.deepEqual(inOrder({ x: "?", c: "3", a: "1", gone: undefined, y: "?" }, ["a", "b", "c"]), [
      "a",
      "c",
      "x",
      "y",
    ]);
  });
});
