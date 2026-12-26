import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { pace, ready, words } from "./flow";

describe("chat flow", () => {
  it("keeps every character, and earlier words stay as text is appended", () => {
    const text = " The ferry\nsails at nine. ";
    assert.equal(words(text).join(""), text);
    assert.deepEqual(words("The ferry sa").slice(0, 2), words("The ferry sails").slice(0, 2));
  });

  it("holds back a half word until it ends or the message does", () => {
    assert.equal(ready(words("The fer"), false), 1);
    assert.equal(ready(words("The "), false), 1);
    assert.equal(ready(words("The fer"), true), 2);
    assert.equal(ready([], true), 0);
  });

  it("spreads a burst out and finishes it", () => {
    let left = 100;
    let carry = 0;
    let frames = 0;
    while (left > 0) {
      const step = pace(left, 1 / 60, carry);
      assert.ok(step.count < 10);
      left -= step.count;
      carry = step.carry;
      frames++;
    }
    assert.ok(frames > 30 && frames < 240);
  });
});

test("never cuts a character in half", () => {
  const text = `a${"🌊".repeat(20)}`;
  for (const word of words(text)) assert.ok(word.isWellFormed());
  assert.equal(words(text).join(""), text);
});
