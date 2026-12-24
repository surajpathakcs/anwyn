import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mayKeep, pack, unpack, type Kept } from "./keep";

const field = (name: string, value = "v", more: Partial<Kept> = {}): Kept => ({
  name,
  value,
  type: "text",
  autocomplete: "",
  checked: false,
  ...more,
});

describe("keep", () => {
  it("never keeps secrets, files, hidden fields or what asks not to be", () => {
    for (const type of ["password", "file", "hidden", "submit"]) {
      assert.equal(mayKeep(field("a", "v", { type })), false, type);
    }
    for (const autocomplete of ["off", "cc-number", "billing cc-exp", "new-password", "one-time-code"]) {
      assert.equal(mayKeep(field("a", "v", { autocomplete })), false, autocomplete);
    }
    assert.equal(mayKeep(field("")), false);
    assert.equal(mayKeep(field("a", "v", { autocomplete: "email" })), true);
  });

  it("lists values by name, and only the ticked ones of boxes", () => {
    assert.deepEqual(
      pack([
        field("name", "Ann"),
        field("extra", "dog", { type: "checkbox", checked: true }),
        field("extra", "cot", { type: "checkbox" }),
        field("news", "on", { type: "checkbox" }),
        field("key", "s", { type: "password" }),
      ]),
      { name: ["Ann"], extra: ["dog"], news: [] },
    );
  });

  it("reads back only what it could have written", () => {
    assert.deepEqual(unpack('{"a":["1"],"b":"2","c":[3]}'), { a: ["1"] });
    for (const text of [null, "", "not json", "[1]", "null", "4"]) assert.deepEqual(unpack(text), {});
  });
});
