import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDay } from "./parse";
import { weekStartOf, wordsOf } from "../internal/day-words";

const today = "2026-12-23";
const read = (text: string, locale = "en-GB", bounds: { min?: string; max?: string } = {}): string =>
  parseDay(text, locale, { today, ...bounds });

describe("typed dates", () => {
  it("reads words, taking the year nearest to now", () => {
    for (const text of ["3 jan", "3 January", "jan 3", "3rd Jan", "Sunday, 3 January", "3 of january"]) {
      assert.equal(read(text), "2027-01-03", text);
    }
    assert.equal(read("20 dec"), "2026-12-20");
    assert.equal(read("23 dec"), "2026-12-23");
    assert.equal(read("3 jan 2026"), "2026-01-03");
    assert.equal(read("January 3rd, 2028", "en-US"), "2028-01-03");
    assert.equal(read("2027 jan 3"), "2027-01-03");
  });

  it("moves the year to stay within the bounds", () => {
    assert.equal(read("20 dec", "en-GB", { min: today }), "2027-12-20");
    assert.equal(read("3 jan", "en-GB", { max: today }), "2026-01-03");
    assert.equal(read("1 june", "en-GB", { min: "2030-01-01" }), "2030-06-01");
    assert.equal(read("29 feb"), "2028-02-29");
  });

  it("reads figures in the locale's order", () => {
    assert.equal(read("03/01/2027"), "2027-01-03");
    assert.equal(read("03/01/2027", "en-US"), "2027-03-01");
    assert.equal(read("3.1.27", "de-DE"), "2027-01-03");
    assert.equal(read("3 1"), "2027-01-03");
    assert.equal(read("1 3", "en-US"), "2027-01-03");
    assert.equal(read("2027-01-03", "en-US"), "2027-01-03");
    assert.equal(read("2027/1/3"), "2027-01-03");
    assert.equal(read("14/7/87"), "1987-07-14");
  });

  it("reads other languages, and English in any", () => {
    assert.equal(read("3 janvier 2027", "fr-FR"), "2027-01-03");
    assert.equal(read("3 de enero de 2027", "es-ES"), "2027-01-03");
    assert.equal(read("3 März", "de-DE"), "2027-03-03");
    assert.equal(read("3 marz", "de-DE"), "2027-03-03");
    assert.equal(read("3 january", "de-DE"), "2027-01-03");
    assert.equal(read("2027年1月3日", "ja-JP"), "2027-01-03");
  });

  it("gives back what it can't read", () => {
    const bad = [
      "",
      "soon",
      "3",
      "jan",
      "3 ju",
      "31/02/2027",
      "29 feb 2027",
      "3 jan feb",
      "1/2/3/4",
      "3/1/202",
      "13/13",
    ];
    for (const text of bad) assert.equal(read(text), "", text);
  });

  it("reads back everything the field writes", () => {
    for (const locale of ["en-GB", "en-US", "fr-FR", "de-DE", "es-ES", "it-IT", "pt-BR", "nl-NL", "ja-JP", "th-TH"]) {
      const words = wordsOf(locale);
      for (let month = 1; month <= 12; month++) {
        const day = `2027-${String(month).padStart(2, "0")}-05`;
        assert.equal(read(words.field(day), locale), day, `${locale} ${words.field(day)}`);
      }
    }
  });

  it("starts the week where the locale does", () => {
    assert.equal(weekStartOf("en-GB"), 1);
    assert.equal(weekStartOf("en-US"), 0);
    assert.equal(weekStartOf("ar-EG"), 6);
    assert.equal(weekStartOf("nonsense locale"), 1);
    assert.match(wordsOf("en-GB").full("2026-12-23"), /^Wednesday,? 23 December 2026$/);
    assert.equal(wordsOf("en-GB").weekdays[0].long, "Sunday");
  });
});
