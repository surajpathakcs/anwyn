import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { wordsOf } from "../internal/day-words";
import { fromSearchParams, toSearchParams } from "./address";
import { ends, start, toggled, withField } from "./draft";
import { WORDS } from "./labels";
import { matches } from "./matches";
import { readNumber, writeNumber } from "./number";
import { offersFor } from "./offers";
import { write } from "./sentence";
import type { Filter, FilterField, FilterValue, FilterVerb } from "./types";

const fields: FilterField[] = [
  {
    id: "room",
    label: "Room",
    kind: "choice",
    options: ["Loft", "Garden", "St. Kilda", "Bothy"].map((label) => ({ value: label.toLowerCase(), label })),
  },
  { id: "guest", label: "Guest", kind: "text" },
  { id: "price", label: "Price", kind: "number", unit: "£" },
  { id: "arrives", label: "Arrives", kind: "date" },
  { id: "paid", label: "Paid", kind: "yes" },
  { id: "town", label: "Town", kind: "choice", options: () => Promise.resolve([]) },
];
const one = (field: string, is: FilterVerb, value: FilterValue, id = `${field}-1`): Filter => ({
  id,
  field,
  is,
  value,
});

describe("matches", () => {
  const row = {
    room: "loft",
    tags: ["dog", "late"],
    guest: "Élodie Moran",
    price: 90,
    arrives: "2027-01-08",
    at: new Date(2027, 0, 8, 23, 30),
    paid: false,
    none: null,
  };
  const passes = (field: string, is: FilterVerb, value: FilterValue): boolean => matches(row, [one(field, is, value)]);

  it("knows each verb", () => {
    assert.equal(passes("room", "is", ["loft", "garden"]), true);
    assert.equal(passes("room", "not", ["loft"]), false);
    assert.equal(passes("tags", "is", ["dog"]), true);
    assert.equal(passes("tags", "not", ["dog"]), false);
    assert.equal(passes("guest", "has", "elodie m"), true);
    assert.equal(passes("guest", "lacks", "MORAN"), false);
    assert.equal(passes("guest", "is", "elodie moran"), true);
    assert.equal(passes("price", "least", 90), true);
    assert.equal(passes("price", "most", 89.5), false);
    assert.equal(passes("price", "between", [80, 90]), true);
    assert.equal(passes("price", "is", 90), true);
    assert.equal(passes("arrives", "is", "2027-01-08"), true);
    assert.equal(passes("at", "is", "2027-01-08"), true);
    assert.equal(passes("arrives", "after", "2027-01-08"), false);
    assert.equal(passes("arrives", "between", ["2027-01-08", "2027-01-09"]), true);
    assert.equal(passes("paid", "not", null), true);
  });
  it("lets nothing that isn't there pass for a zero or an early day, and asks nothing of an empty filter", () => {
    for (const field of ["none", "missing", "toString"]) {
      assert.equal(passes(field, "most", 100), false);
      assert.equal(passes(field, "before", "2030-01-01"), false);
      assert.equal(passes(field, "has", "a"), false);
      assert.equal(passes(field, "lacks", "a"), true);
    }
    assert.equal(passes("room", "is", []), true);
    assert.equal(matches(null, [one("room", "is", ["loft"])]), false);
  });
  it("searches everything, or what it's told to", () => {
    const search = [one("", "has", "moran 90")];
    assert.equal(matches(row, search), true);
    assert.equal(
      matches(row, search, () => "nothing"),
      false,
    );
  });
});

describe("the address", () => {
  it("comes back as it went", () => {
    const all = [
      one("", "has", "dog & cat", "search"),
      one("room", "is", ["loft", "st. kilda"]),
      one("guest", "has", "a_b.c=1&2 ü"),
      one("price", "between", [-1.5, 80]),
      one("arrives", "after", "2027-01-08"),
      one("paid", "not", null),
    ];
    assert.deepEqual(fromSearchParams(new URLSearchParams(toSearchParams(all).toString()), fields), all);
    assert.equal(toSearchParams([all[1]]).toString(), "room=is.loft.st_.+kilda");
  });
  it("leaves nonsense out", () => {
    const nonsense = [
      "room",
      "room=",
      "room=loft",
      "room=is",
      "room=is.",
      "room=is.attic",
      "room=between.loft.garden",
      "price=least.",
      "price=least.NaN",
      "price=least.Infinity",
      "price=least.0x10",
      "price=least.1e999",
      "price=between.1",
      "arrives=is.2027-02-30",
      "arrives=is.2027-1-1",
      "arrives=between.2027-01-01",
      "guest=has.+++",
      "guest=has",
      "paid=is.yes",
      "paid=__proto__",
      "__proto__=is.loft",
      "constructor=is.loft",
      "town=is.",
      "q=+",
      "%E0%A4%A=%",
      "page=2",
    ];
    for (const text of nonsense) assert.deepEqual(fromSearchParams(new URLSearchParams(text), fields), [], text);
    assert.deepEqual(
      fromSearchParams(new URLSearchParams("room=is.loft.attic.loft&room=is.loft&price=between.9.2&q=a&q=b"), fields),
      [one("room", "is", ["loft"]), one("price", "between", [2, 9]), one("", "has", "a", "search")],
    );
  });
});

describe("numbers", () => {
  it("reads them as they're typed", () => {
    const read: [string, number | null][] = [
      ["80", 80],
      ["£1,200", 1200],
      ["1.234,5", 1234.5],
      ["1,234,567.25", 1234567.25],
      ["12,5", 12.5],
      ["0,125", 0.125],
      ["−3 kr", -3],
      [".5", 0.5],
      ["1e5", null],
      ["", null],
      ["1-2", null],
      ["eighty", null],
    ];
    for (const [text, number] of read) assert.equal(readNumber(text), number, text);
  });
  it("writes the unit where it goes", () => {
    assert.equal(writeNumber(1200, "£", "en-GB"), "£1,200");
    assert.equal(writeNumber(-5, "£", "en-GB"), "-£5");
    assert.equal(writeNumber(3, "nights", "en-GB"), "3 nights");
    assert.equal(writeNumber(3, "%", "en-GB"), "3%");
  });
});

describe("sentences and offers", () => {
  const tongue = {
    labels: WORDS,
    locale: "en-GB",
    days: wordsOf("en-GB"),
    nameOf: (_: unknown, value: string) => value,
  };
  it("says a filter", () => {
    const say = (filter: Filter): string =>
      write(
        filter,
        fields.find(({ id }) => id === filter.field),
        tongue,
      ).whole;
    assert.equal(say(one("room", "is", ["a", "b"])), "Room is a or b");
    assert.equal(say(one("room", "not", ["a", "b", "c", "d"])), "Room is not a, b or 2 more");
    assert.equal(say(one("price", "between", [80, 120])), "Price is between £80 and £120");
    assert.equal(say(one("paid", "not", null)), "Paid is no");
    assert.equal(say(one("gone", "is", ["x"])), "gone is x");
  });
  it("finds fields, values, words and numbers", () => {
    const offers = (text: string): string[] =>
      offersFor(fields, text).map((offer) =>
        [offer.kind, offer.field.id, "value" in offer ? offer.value : ""].join(" ").trim(),
      );
    assert.equal(offers("").length, fields.length);
    assert.deepEqual(offers("loft"), ["whole room loft", "whole guest loft", "look town"]);
    assert.deepEqual(offers("room lo"), ["whole room loft", "whole guest room lo", "look town"]);
    assert.deepEqual(offers("80"), ["whole price 80", "whole guest 80", "look town"]);
    assert.deepEqual(offers("room").slice(0, 2), ["field room", "whole guest room"]);
  });
  it("goes on with the choice there is, and puts two ends in order", () => {
    const there = [one("guest", "has", "a"), one("room", "is", ["loft"], "mine")];
    assert.equal(withField(start(there), fields[0], there).id, "mine");
    assert.equal(withField(start(there), fields[1], there).id, "guest-2");
    assert.deepEqual(toggled(["a", "b"], "a"), ["b"]);
    assert.deepEqual(ends(10, 9), [9, 10]);
  });
});
