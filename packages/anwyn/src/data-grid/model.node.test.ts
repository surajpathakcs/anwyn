import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { wordsOf } from "../internal/day-words";
import { LABELS } from "./labels";
import { between, carryLine, cellAt, edgeFrom, everything, rectOf, runOf, stretch, through } from "./range";
import { choicesFor, readerOf, type Kind } from "./read";
import { goOn } from "./series";
import { fromTsv, laid, toHtml, toTsv } from "./tsv";
import type { GridKind } from "./types";

const places = (keys: string): Map<string, number> => new Map(keys.split("").map((key, i) => [key, i]));
const line = (anchor: number, head: number, at = anchor) => ({ anchor, head, at });

describe("a selection", () => {
  it("stretches from where it began, either way", () => {
    const range = stretch(cellAt(3, 3), 1, 5);
    assert.deepEqual(rectOf(range), { top: 1, bottom: 3, left: 3, right: 5 });
    assert.deepEqual([range.row.at, range.col.at], [3, 3]);
  });

  it("goes through line by line, and round", () => {
    const seen = (across: boolean, back = false): string[] => {
      let range = between(1, 1, 2, 2);
      return Array.from({ length: 4 }, () => {
        range = through(range, across, back);
        return `${range.row.at}${range.col.at}`;
      });
    };
    assert.deepEqual(seen(true), ["12", "21", "22", "11"]);
    assert.deepEqual(seen(false), ["21", "12", "22", "11"]);
    assert.deepEqual(seen(true, true), ["22", "21", "12", "11"]);
  });

  it("jumps to the end of a run, or over a gap", () => {
    const row = [1, 1, 0, 0, 1, 0];
    const jump = (at: number, step: 1 | -1) => edgeFrom(at, step, row.length, (i) => row[i] === 1);
    assert.deepEqual([jump(0, 1), jump(1, 1), jump(4, 1), jump(5, 1), jump(4, -1), jump(0, -1)], [1, 4, 5, 5, 1, 0]);
  });

  it("follows its rows, and lets go of them when others come between", () => {
    const before = ["a", "b", "c", "d", "e", "f"];
    assert.deepEqual(carryLine(line(1, 3), before, places("xabcdef")), line(2, 4));
    assert.deepEqual(carryLine(line(1, 3), before, places("abxcdef")), line(1, 1));
    assert.deepEqual(carryLine(line(1, 3), before, places("adef")), line(1, 1));
    assert.deepEqual(carryLine(line(2, 2), before, places("abdef")), line(2, 2)); // the next stands there now
    assert.deepEqual(carryLine(line(5, 5), before, places("ab")), line(1, 1));
    const all = everything(6, 1).row;
    assert.deepEqual(carryLine(all, before, places("abxcdefg")), { anchor: 0, head: 7, at: 0, all: true });
  });
});

describe("a block held by name", () => {
  it("is found where it stands now, and nowhere once it's broken up", () => {
    assert.deepEqual(runOf(["b", "c"], places("xabcd")), [2, 3]);
    for (const now of ["abxc", "ab", "cb"]) assert.equal(runOf(["b", "c"], places(now)), null, now);
  });
});

describe("text on the clipboard", () => {
  it("reads what spreadsheets write", () => {
    assert.deepEqual(fromTsv("a\tb\r\nc\td\r\n"), [["a", "b"], ["c", "d"]]); // prettier-ignore
    assert.deepEqual(fromTsv('"two\nlines"\t"say ""hi"""\t5" pipe\t"half" done'), [
      ["two\nlines", 'say "hi"', '5" pipe', '"half" done'],
    ]);
    // Excel, with an empty cell last, and one empty cell alone.
    assert.deepEqual(fromTsv("1\r\n\r\n"), [["1"], [""]]);
    assert.deepEqual([fromTsv("\r\n"), fromTsv("")], [[[""]], [[""]]]);
    assert.deepEqual(fromTsv('"never closed\tb'), [['"never closed', "b"]]);
  });

  it("writes what it reads back", () => {
    const cells = [
      ["a\tb", 'q"q', ""],
      ["x\ny", " ", '"'],
    ];
    // What's empty at the very end counts too.
    for (const block of [cells, [["1"], [""]], [[""]], [[""], [""]], [["", ""]], [["1"]]])
      assert.deepEqual(fromTsv(toTsv(block)), block);
    assert.equal(toTsv([["1"], ["2"]]), "1\n2");
    assert.match(
      toHtml([["<b>", "0123"]], [false, true]),
      /<td>&lt;b&gt;<\/td><td style='mso-number-format:"\\@"'>0123/,
    );
  });

  it("lies once, or over all that's selected, and says what falls off the edge", () => {
    const grid = { rows: 5, cols: 4 };
    const whole = laid({ rows: 1, cols: 1 }, { top: 0, left: 0, bottom: 4, right: 3 }, grid);
    assert.deepEqual([whole.rows, whole.cols, whole.lostRows, whole.lostCols], [5, 4, 0, 0]);
    const off = laid({ rows: 4, cols: 3 }, { top: 3, left: 2, bottom: 3, right: 2 }, grid);
    assert.deepEqual([off.rows, off.cols, off.lostRows, off.lostCols], [2, 2, 2, 1]);
  });
});

describe("filling", () => {
  it("goes on with a clear series, and repeats anything else", () => {
    assert.deepEqual(goOn([0.1, 0.2], 3, false), [0.3, 0.4, 0.5]);
    assert.deepEqual(goOn([10, 20], 3, true), [0, -10, -20]);
    assert.deepEqual(goOn([1, 2, 4], 4, true), [4, 2, 1, 4]);
    assert.deepEqual(goOn([7], 2, false), [7, 7]);
    assert.deepEqual(goOn(["Loft", null, true], 4, false), ["Loft", null, true, "Loft"]);
    assert.deepEqual(goOn(["2026-12-31"], 2, false), ["2027-01-01", "2027-01-02"]);
    assert.deepEqual(goOn(["2026-12-01", "2026-12-08"], 1, true), ["2026-11-24"]);
    assert.deepEqual(goOn(["2026-11-15", "2026-12-15"], 2, false), ["2027-01-15", "2027-02-15"]);
    assert.deepEqual(goOn(["2026-12-31", "2027-01-31"], 2, false), ["2027-02-28", "2027-03-31"]);
  });
});

describe("reading what's typed", () => {
  const reader = (locale: string) => readerOf(locale, wordsOf(locale), LABELS);
  const kind = (name: GridKind): Kind => ({ kind: name, options: [{ value: "l", label: "Loft" }] });
  const read = (text: string, name: GridKind, locale = "en-GB") => {
    const got = reader(locale).read(text, kind(name), "2026-12-24");
    return got.reason === undefined ? got.value : got;
  };

  it("takes numbers as the locale writes them", () => {
    assert.equal(read("\u00a31,234.50", "number"), 1234.5);
    assert.equal(read("1.234,50 \u20ac", "number", "de-DE"), 1234.5);
    assert.equal(read("(12)", "number"), -12);
    assert.equal(read("12.5%", "number"), 0.125);
    assert.equal(read("1.5E+03", "number"), 1500);
    assert.equal(read("  ", "number"), null);
    assert.deepEqual(["1 234 567.5", "-\u00a35", "\u00a3 -5", "(\u00a35)", "\u00a31,000", "+5", "5 %"].map((text) => read(text, "number")), [1234567.5, -5, -5, -5, 1000, 5, 0.05]); // prettier-ignore
    assert.equal(read("1 234,5", "number", "fr-FR"), 1234.5);
    for (const text of [
      "10 20",
      "10\n200",
      "10\t200",
      "1\u00a32",
      "1%2",
      "1 2345",
      "1.5 000",
      "-(5)",
      "(5",
      "\u00a35\u00a3",
    ])
      assert.equal(typeof read(text, "number"), "object", text);
    for (const text of ["abc", "1,23", "1.2.3", "12 rooms", "--1"])
      assert.deepEqual(read(text, "number"), { reason: `\u201c${text}\u201d isn't a number` });
  });

  it("takes dates in figures or words", () => {
    for (const text of ["24/12/2026", "24.12.26", "24 dec", "Dec 24th, 2026", "2026-12-24", "2026-12-24 00:00:00"])
      assert.equal(read(text, "date"), "2026-12-24", text);
    assert.equal(read("12/24/2026", "date", "en-US"), "2026-12-24");
    for (const text of ["26/12/24", "2026/12/24", "12/24"]) assert.equal(read(text, "date", "ja"), "2026-12-24", text);
    assert.equal(read("05/04/03", "date", "ja"), "2005-04-03");
    assert.equal(read("05/04/03", "date"), "2003-04-05");
    for (const text of ["31/02/2026", "soon", "12", "1/2/3/4"]) assert.equal(typeof read(text, "date"), "object", text);
  });

  it("takes choices by name, and ticks", () => {
    assert.equal(read("loft", "choice"), "l");
    assert.deepEqual(read("Barn", "choice"), { reason: "\u201cBarn\u201d isn't one of the choices" });
    assert.deepEqual([read("TRUE", "check"), read("", "check"), read("no", "check")], [true, false, false]);
    const paid = ["Paid in full", "Paid"].map((label) => ({ value: label, label }));
    assert.deepEqual(choicesFor(paid, "paid").map(({ label }) => label), ["Paid", "Paid in full"]); // prettier-ignore
    const options = ["Old barn", "Barn"].map((label) => ({ value: label, label }));
    assert.equal(choicesFor(options, "bar")[0].label, "Barn");
  });

  it("reads back what it writes", () => {
    for (const locale of ["en-GB", "en-US", "de-DE", "fr-FR", "de-CH", "ar-EG", "ja-JP", "hi-IN"]) {
      const { read, write, copy } = reader(locale);
      const all = [["number", -1234567.891], ["date", "2026-02-03"], ["choice", "l"], ["check", true]] as const; // prettier-ignore
      for (const [name, value] of all)
        for (const as of [write, copy])
          assert.deepEqual(read(as(value, kind(name)), kind(name), "2026-12-24"), { value }, `${locale} ${name}`);
    }
  });
});
