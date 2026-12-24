import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { caretOf, editOf, type Erased } from "../internal/typed-text";
import { isComplete, read, settle, take, understand, valueOf, write, type Allowed, type Dialled } from "./dialled";

const all: Allowed = () => true;
const shown = (dialled: Dialled, allowed = all): string => write(dialled, understand(dialled, allowed)).text;
const value = (dialled: Dialled, allowed = all): string => valueOf(understand(dialled, allowed));
const whose = (dialled: Dialled, allowed = all): string => understand(dialled, allowed).country?.id ?? "";

/** Types, or pastes, `put` where the caret is, as a browser would. */
function put(dialled: Dialled, caret: number, put: string, erased: Erased = null, allowed = all) {
  const was = write(dialled, understand(dialled, allowed));
  const start = erased === "back" ? caret - 1 : caret;
  const end = erased === "forward" ? caret + 1 : caret;
  const now = was.text.slice(0, start) + put + was.text.slice(end);
  const next = take(dialled, editOf(was, now, start + put.length, erased), allowed);
  const text = write(next.dialled, understand(next.dialled, allowed));
  return { ...next, text: text.text, at: caretOf(text, next.caret) };
}
/** Key by key, at the end. */
function type(chosen: string, keys: string, allowed = all) {
  let dialled: Dialled = { chosen, isPicked: false, typed: "" };
  const seen: string[] = [];
  for (const key of keys) {
    const next = put(dialled, shown(dialled, allowed).length, key, null, allowed);
    dialled = next.dialled;
    seen.push(next.text);
  }
  return { dialled, seen };
}

describe("read", () => {
  it("takes any way of writing the same number", () => {
    for (const text of [
      "+44 7400 123456",
      "+44 (0)7400 123456",
      "0044 7400 123456",
      "07400 123456",
      "(07400) 12-34-56",
      "7400123456",
      "447400123456",
      "tel:+44-7400-123456",
      "+４４ ７４００ １２３４５６",
      "+44 7400 123456 ext. 12",
    ]) {
      const settled = settle(read(text, "GB", all), all);
      assert.equal(value(settled), "+447400123456", text);
      assert.equal(shown(settled), "7400 123456", text);
    }
  });
  it("goes where the code says", () => {
    const norway = read("+47 22 12 34 56", "GB", all);
    assert.deepEqual([whose(norway), shown(norway)], ["NO", "22 12 34 56"]);
    assert.equal(whose(read("004722123456", "GB", all)), "NO");
    assert.equal(whose(read("011 47 22 12 34 56", "US", all)), "NO");
    assert.equal(whose(read("0011 47 22 12 34 56", "AU", all)), "NO");
    assert.equal(whose(read("+1 506 234 5678", "GB", all)), "CA");
  });
  it("keeps the 0 where it's part of the number", () => {
    const rome = read("+39 06 1234 5678", "GB", all);
    assert.deepEqual([value(rome), whose(rome)], ["+390612345678", "IT"]);
    assert.equal(value(settle(read("06 1234 5678", "IT", all), all)), "+390612345678");
  });
  it("an 8 in Russia is dialled first only if there's a digit too many", () => {
    assert.equal(value(read("8 912 345-67-89", "RU", all)), "+79123456789");
    assert.equal(value(read("800 123-45-67", "RU", all)), "+78001234567");
  });
  it("shows a number from a country that isn't taken, and doesn't call it complete", () => {
    const only: Allowed = ({ id }) => id === "GB";
    const paris = read("0033 6 12 34 56 78", "GB", only);
    assert.equal(shown(paris, only), "+33 6 12 34 56 78");
    assert.equal(isComplete(understand(paris, only)), false);
    assert.equal(value(paris, only), "+33612345678");
  });
  it("one that shares the code isn't taken either", () => {
    const only: Allowed = ({ id }) => id === "US";
    for (const [text, id] of [
      ["+1 506 234 5678", "CA"],
      ["(268) 464-1234", "AG"],
    ]) {
      const { country, isTaken } = understand(read(text, "US", only), only);
      assert.deepEqual([country?.id, isTaken], [id, false], text);
      const picked = { ...read(text, "US", only), isPicked: true };
      assert.equal(isComplete(understand(picked, only)), false, text);
    }
    for (const text of ["201 555 0123", "800 234 5678"]) {
      assert.equal(isComplete(understand(read(text, "US", only), only)), true, text);
    }
  });
  it("finds the number among other words, and the first of two", () => {
    for (const text of [
      "Fax 02079460018",
      "#02079460018",
      "020 7946 0018 x 12 34",
      "020 7946 0018 #12",
      "020 7946 0018;ext=12",
      "020 7946 0018 / 020 7946 0019",
      "+44 20 7946 0018/+44 20 7946 0019",
      "Tel. 020 7946 0018, Fax 020 7946 0019",
    ]) {
      assert.equal(value(settle(read(text, "GB", all), all)), "+442079460018", text);
    }
    assert.equal(value(settle(read("089/1234567", "DE", all), all)), "+49891234567");
  });
  it("a code without its plus: only if that's the one way it makes a number", () => {
    assert.equal(value(read("442079460018", "GB", all)), "+442079460018");
    // Germany has numbers of both lengths, so nobody can tell.
    assert.equal(value(read("4915112345678", "DE", all)), "+494915112345678");
  });
  it("nothing, and nonsense", () => {
    assert.equal(value(read("", "GB", all)), "");
    assert.equal(value(read("ring me", "GB", all)), "");
    assert.equal(value(read("+", "GB", all)), "");
    assert.equal(shown(read("+999 12", "GB", all)), "+99912");
  });
});

describe("typing", () => {
  it("spaces it as it goes, and leaves the 0 until the field is left", () => {
    const { dialled, seen } = type("GB", "07400 123");
    assert.deepEqual(seen, ["0", "07", "074", "0740", "07400", "07400", "07400 1", "07400 12", "07400 123"]);
    assert.equal(value(dialled), "+447400123");
    assert.equal(shown(settle(dialled, all)), "7400 123");
  });
  it("a code changes the country as soon as it's clear, with a plus or a 00", () => {
    const plus = type("GB", "+4722");
    assert.deepEqual(plus.seen, ["+", "+4", "", "2", "22"]);
    assert.equal(whose(plus.dialled), "NO");
    assert.equal(value(type("GB", "004722123456").dialled), "+4722123456");
    assert.deepEqual(type("GB", "+44 07").seen, ["+", "+4", "", "", "0", "07"]);
  });
  it("the first digits find the place among those that share a code", () => {
    const { dialled } = type("US", "506");
    assert.equal(whose(dialled), "CA");
    assert.equal(whose(put(dialled, 3, "", "back").dialled), "US");
  });
  it("a country just picked stays until the number changes", () => {
    const { dialled } = type("US", "506");
    const picked = { ...dialled, chosen: "US", isPicked: true };
    assert.equal(whose(picked), "US");
    assert.equal(whose(put(picked, 3, "2").dialled), "CA");
  });
});

describe("in the middle", () => {
  const { dialled } = type("GB", "7400123456");
  it("the caret stays by its digit", () => {
    const added = put(type("GB", "740012345").dialled, 2, "9");
    assert.deepEqual([added.text, added.at], ["7490 012345", 3]);
    const gone = put(dialled, 5, "", "back");
    assert.deepEqual([gone.text, gone.at], ["7401 23456", 3]);
  });
  it("a whole number with its code takes the place of what's there", () => {
    const pasted = put(dialled, 3, "+47 22 12 34 56");
    assert.deepEqual([whose(pasted.dialled), pasted.text, pasted.at], ["NO", "22 12 34 56", 11]);
  });
  it("a plus before the digits makes them a number from abroad", () => {
    const plus = put(type("GB", "4722").dialled, 0, "+");
    assert.deepEqual([plus.text, plus.at], ["+4722", 1], "it waits, for more may come");
    const left = settle(plus.dialled, all);
    assert.deepEqual([whose(left), shown(left)], ["NO", "22"]);
  });
  it("a code put before a number isn't mixed up with it", () => {
    let next = put(type("GB", "7400123456").dialled, 0, "+");
    assert.deepEqual([whose(next.dialled), next.text], ["", "+7400123456"], "not Russia");
    next = put(next.dialled, 1, "4");
    next = put(next.dialled, 2, "7");
    assert.deepEqual([whose(next.dialled), next.dialled.typed, next.at], ["NO", "7400123456", 0]);
  });
  it("a part that begins with 00 is only a part", () => {
    const pasted = put(type("GB", "0207946").dialled, 8, "0018");
    assert.equal(pasted.text, "020 7946 0018");
  });
});

describe("refusing", () => {
  const { dialled } = type("GB", "74");
  it("letters and a plus out of place, but not the ways people space", () => {
    assert.equal(put(dialled, 2, "x").refused, "x");
    assert.equal(put(dialled, 2, "+").refused, "+");
    for (const mark of [" ", "-", "(", ")", ".", "/"]) assert.equal(put(dialled, 2, mark).refused, null, mark);
    assert.equal(put(dialled, 2, "hello").refused, "h");
    assert.equal(put(dialled, 2, "x").text, "74");
  });
  it("more digits than any number has", () => {
    const { dialled } = type("GB", "7".repeat(30));
    assert.ok(value(dialled).length <= 16, value(dialled));
    assert.equal(put(dialled, shown(dialled).length, "7").refused, "7");
  });
});
