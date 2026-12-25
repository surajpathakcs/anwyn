import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { localToday } from "../internal/day-context";
import { wordsOf } from "../internal/day-words";
import { fromSearchParams, toSearchParams } from "./address";
import { readDay } from "./day";
import { ends, start, textOf, toggled, withField } from "./draft";
import { WORDS } from "./labels";
import { lookUp, usable } from "./lookup";
import { matches } from "./matches";
import { readNumber, writeNumber } from "./number";
import { offersFor } from "./offers";
import { write } from "./sentence";
import { changes, trace } from "./steps";
import type { Filter, FilterField, FilterOption, FilterValue, FilterVerb } from "./types";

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
  it("takes two ends either way round, and big integers", () => {
    assert.equal(passes("price", "between", [100, 80]), true);
    assert.equal(passes("arrives", "between", ["2027-01-09", "2027-01-07"]), true);
    const big = (is: FilterVerb, value: FilterValue): boolean => matches({ n: 20n }, [one("n", is, value)]);
    assert.equal(big("least", 5) && big("is", 20) && big("is", ["20"]) && big("between", [30, 10]), true);
    assert.equal(big("most", 5), false);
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

describe("an address made by anyone", () => {
  it("is read in no time, up to a hundred filters", () => {
    const many = (count: number): URLSearchParams =>
      new URLSearchParams(Array.from({ length: count }, (_, i) => ["guest", `has.w${i}`]));
    const from = performance.now();
    const all = fromSearchParams(many(50_000), fields);
    assert.ok(performance.now() - from < 1000);
    assert.equal(all.length, 100);
    assert.equal(new Set(all.map(({ id }) => id)).size, 100);
  });
  it("keeps an empty value that a server gave", () => {
    const none = [one("town", "is", [""])];
    assert.deepEqual(fromSearchParams(toSearchParams(none), fields), none);
  });
});

describe("what an app hands back", () => {
  const [a, b, c] = ["a", "b", "c"].map((text, i) => one("guest", "has", text, `guest-${i + 1}`));
  it("knows what has gone when the ids are given anew", () => {
    const renumbered = [one("guest", "has", "b"), one("guest", "has", "c", "guest-2")];
    assert.deepEqual(changes([a, b, c], renumbered), { gone: [a], news: [] });
    const changed = one("guest", "has", "d", "server-0");
    assert.deepEqual(changes([a], [changed]), { gone: [], news: [changed] });
    assert.deepEqual(changes([a, b, c], []).gone.length, 3);
    // The page has been renumbered, what was asked for since hasn't.
    assert.equal(trace("guest-1", renumbered, [b, c]), b);
    assert.equal(trace("guest-1", [a, b], [b, c]), undefined);
  });
  it("finds the same by one more letter as by all at once", () => {
    const rooms = (): FilterOption[] =>
      ["Bar loft", "Loft", "Attic", "Lo", "Garden Loft"].map((label) => ({ value: label, label }));
    const typed = rooms();
    for (const text of ["l", "lo", "lof", "loft", "loft g", "lo"])
      assert.deepEqual(lookUp(typed, text), lookUp(rooms(), text), text);
  });
  it("drops options that aren't any", () => {
    const answer = [null, 1, { value: "x" }, { value: 1, label: "One" }, { value: "a", label: "A", count: {} }];
    assert.deepEqual(usable([...answer, { value: "a", label: "B" }]), [{ value: "a", label: "A" }]);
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
    for (const [text, number] of read) assert.equal(readNumber(text, "en-GB"), number, text);
    const german: [string, number][] = [
      ["1.200", 1200],
      ["1,200", 1.2],
      ["1.5", 1.5],
      ["1.234.567,25", 1234567.25],
    ];
    for (const [text, number] of german) assert.equal(readNumber(text, "de-DE"), number, text);
    assert.equal(readNumber("80k", "en-GB"), 80_000);
    assert.equal(readNumber("1.1k", "en-GB"), 1100);
    assert.equal(readNumber("300 K", "en-GB", "K"), 300);
    assert.equal(readNumber("-٥٫٥", "ar-EG"), -5.5);
  });
  it("puts a number back in the line so that it's read the same", () => {
    for (const locale of ["en-GB", "de-DE", "ar-EG", "fr-FR"])
      for (const value of [1.234, 1234, -0.5, 1e-7, 0.1])
        assert.equal(readNumber(textOf(fields[2], value, locale), locale), value, `${value} ${locale}`);
  });
  it("writes the unit where it goes", () => {
    assert.equal(writeNumber(1200, "£", "en-GB"), "£1,200");
    assert.equal(writeNumber(-5, "£", "en-GB"), "-£5");
    assert.equal(writeNumber(3, "nights", "en-GB"), "3 nights");
    assert.equal(writeNumber(3, "%", "en-GB"), "3%");
    assert.equal(writeNumber(-5, "£", "ar-EG"), "-£٥");
    assert.equal(writeNumber(1e-7, undefined, "en-GB"), "0.0000001");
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
      offersFor(fields, text, tongue).map((offer) =>
        [offer.kind, offer.field.id, "value" in offer ? offer.value : ""].join(" ").trim(),
      );
    assert.equal(offers("").length, fields.length);
    assert.deepEqual(offers("loft"), ["whole room loft", "whole guest loft", "look town"]);
    assert.deepEqual(offers("room lo"), ["whole room loft", "whole guest room lo", "look town"]);
    assert.deepEqual(offers("80"), ["whole price 80", "whole guest 80", "look town"]);
    assert.deepEqual(offers("room").slice(0, 2), ["field room", "whole guest room"]);
  });
  it("reads a sentence as it would be written, and offers it first", () => {
    const first = (text: string): string => {
      const [offer] = offersFor(fields, text, tongue);
      if (offer.kind === "look") return `look ${offer.field.id} ${offer.text}`;
      return offer.kind === "whole" ? write({ ...offer, field: offer.field.id }, offer.field, tongue).whole : "";
    };
    const day = tongue.days.field(readDay("8 jan", tongue.days, localToday()) ?? "");
    const said: [string, string][] = [
      ["room is loft", "Room is loft"],
      ["Room not gard", "Room is not garden"],
      ["price 200", "Price is at least £200"],
      ["price is 200", "Price is £200"],
      ["price at most £1,200", "Price is at most £1,200"],
      ["price between 120 and 80", "Price is between £80 and £120"],
      ["80k", "Price is at least £80,000"],
      ["8 jan", `Arrives is ${day}`],
      ["arrives after jan 8th", `Arrives is after ${day}`],
      ["guest doesn't contain Mo R", "Guest doesn't contain Mo R"],
      ["guest morag", "Guest contains morag"],
      ["paid is no", "Paid is no"],
      ["town is ob", "look town ob"],
    ];
    for (const [text, wanted] of said) assert.equal(first(text), wanted, text);
    // Not a price, and not a day.
    for (const text of ["price soon", "80 days", "8 loft", "8"])
      assert.ok(!offersFor(fields, text, tongue).some(({ kind, field }) => kind === "whole" && field.kind === "date"));
    assert.equal(first("price soon"), "Guest contains price soon");
  });
  it("reads a day with the nearest year", () => {
    const read = (text: string, locale = "en-GB"): string | null => readDay(text, wordsOf(locale), "2026-12-25");
    assert.equal(read("8 jan"), "2027-01-08");
    assert.equal(read("1 Dec"), "2026-12-01");
    assert.equal(read("8 January 2031"), "2031-01-08");
    assert.equal(read("29 feb"), "2028-02-29");
    assert.equal(read("8/1/2027"), "2027-01-08");
    assert.equal(read("1/8/2027", "en-US"), "2027-01-08");
    assert.equal(read("8. März", "de-DE"), "2027-03-08");
    for (const text of ["8", "jan", "31 feb", "8 ju", "8 jan 9 10", "1.200"]) assert.equal(read(text), null, text);
  });
  it("goes on with the choice there is, and puts two ends in order", () => {
    const there = [one("guest", "has", "a"), one("room", "is", ["loft"], "mine")];
    assert.equal(withField(start(there), fields[0], there).id, "mine");
    assert.equal(withField(start(there), fields[1], there).id, "guest-2");
    assert.deepEqual(toggled(["a", "b"], "a"), ["b"]);
    assert.deepEqual(ends(10, 9), [9, 10]);
  });
});
