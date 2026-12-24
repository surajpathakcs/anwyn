import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { choicesIn, countryFrom, search, withFavourites } from "./choices";
import { codeIn, COUNTRIES, countryOf, grouped, isWhole, mainOf, ownerOf, sharing, type Country } from "./numbering";

const country = (id: string): Country => {
  const found = countryOf(id);
  assert.ok(found, id);
  return found;
};
const text = (id: string, digits: string): string =>
  grouped(country(id), digits)
    .map((group) => group.join(""))
    .join("");

describe("the table", () => {
  it("is whole: a code, lengths and rules that work for every country", () => {
    assert.equal(COUNTRIES.length, 245);
    for (const { id, code, lengths, lead, spacings } of COUNTRIES) {
      assert.match(id, /^[A-Z]{2}$/);
      assert.match(code, /^[1-9]\d{0,2}$/);
      assert.ok(lengths.length && lengths.every((length) => length >= 4 && length <= 15), id);
      assert.doesNotThrow(() => new RegExp(lead));
      for (const { lead, groups } of spacings) {
        assert.doesNotThrow(() => new RegExp(lead), id);
        assert.ok(groups.length > 0 && groups.every(({ least, most }) => least > 0 && most >= least), id);
      }
    }
  });
  it("no code is the beginning of another, and each has one main country", () => {
    const codes = [...new Set(COUNTRIES.map((one) => one.code))];
    for (const code of codes) {
      assert.equal(codeIn(`${code}999`), code);
      if (sharing(code).length > 1) assert.equal(sharing(code).filter((one) => one.isMain).length, 1, code);
    }
    assert.equal(mainOf("44")?.id, "GB");
    assert.equal(codeIn("99"), undefined);
  });
});

// The examples are the ones in libphonenumber's own data.
describe("grouped", () => {
  it("writes whole numbers as their countries do", () => {
    assert.equal(text("GB", "7400123456"), "7400 123456");
    assert.equal(text("GB", "2079460958"), "20 7946 0958");
    assert.equal(text("NO", "40612345"), "40 61 23 45");
    assert.equal(text("US", "2015550123"), "201-555-0123");
    assert.equal(text("CA", "5062345678"), "506-234-5678");
    assert.equal(text("FR", "612345678"), "6 12 34 56 78");
    assert.equal(text("RU", "9123456789"), "912 345-67-89");
    assert.equal(text("IT", "0212345678"), "02 1234 5678");
  });
  it("keeps its groups while it's typed", () => {
    assert.deepEqual(
      ["7", "7400", "74001", "7400123"].map((digits) => text("GB", digits)),
      ["7", "7400", "7400 1", "7400 123"],
    );
    assert.deepEqual(
      ["2", "20155", "2015550"].map((digits) => text("US", digits)),
      ["2", "201-55", "201-555-0"],
    );
  });
  it("goes on in threes when it's like nothing known", () => {
    assert.equal(text("GB", "740012345678"), "740 012 345 678");
  });
});

it("isWhole goes by the lengths, and by the kind of number", () => {
  assert.equal(isWhole(country("GB"), "7400123456"), true);
  assert.equal(isWhole(country("GB"), "740012345"), false);
  assert.equal(isWhole(country("GB"), "74001234567"), false);
  assert.equal(isWhole(country("NO"), "40612345"), true);
});

it("ownerOf tells the countries of one code apart, where the digits can", () => {
  assert.equal(ownerOf(country("US"), "506").id, "CA");
  assert.equal(ownerOf(country("US"), "50").id, "US");
  assert.equal(ownerOf(country("CA"), "2015550123").id, "US");
  assert.equal(ownerOf(country("CA"), "8005550123").id, "CA");
  assert.equal(ownerOf(country("GB"), "1481").id, "GG");
  assert.equal(ownerOf(country("GG"), "7781123456").id, "GG");
  assert.equal(ownerOf(country("RU"), "7").id, "KZ");
});

describe("choices", () => {
  const all = choicesIn("en", () => true);
  const ids = (typed: string): string[] => search(all, typed).map((choice) => choice.id);
  it("found by what else people call them", () => {
    const wanted = {
      US: ["USA", "America"],
      AE: ["UAE"],
      GB: ["England", "Scotland", "Great Britain", "scot"],
      NL: ["Holland"],
      CI: ["Ivory Coast"],
      TR: ["Turkey"],
    };
    for (const [id, names] of Object.entries(wanted)) for (const name of names) assert.equal(ids(name)[0], id, name);
  });
  it("found by name, letters, code or number", () => {
    assert.equal(ids("united k")[0], "GB");
    assert.equal(ids("uk")[0], "GB");
    assert.equal(ids("gb")[0], "GB");
    assert.equal(ids("cote")[0], "CI");
    assert.equal(ids("+47")[0], "NO");
    assert.deepEqual([ids("+44")[0], ids("+1")[0], ids("+7")[0]], ["GB", "US", "RU"], "the main one first");
    assert.ok(ids("+1").length > 20);
    assert.deepEqual(ids("1 268"), ["AG"]);
    assert.deepEqual(ids("+1 268 464 1234"), ["AG"]);
    assert.equal(ids("0047 22 12")[0], "NO");
    assert.deepEqual(ids("zzz"), []);
    assert.equal(ids(" ").length, 245);
  });
  it("in the page's language, or English if there's no such thing", () => {
    assert.equal(choicesIn("de", ({ id }) => id === "DE")[0].name, "Deutschland");
    assert.equal(choicesIn("not a language", ({ id }) => id === "DE")[0].name, "Germany");
  });
  it("puts the favourites first, once, in their own order", () => {
    const [first, rest] = withFavourites(all, ["NO", "GB", "XX"]);
    assert.deepEqual(
      first.map((choice) => choice.id),
      ["NO", "GB"],
    );
    assert.equal(rest.length, 243);
  });
  it("starts in the country that's said, else the language's own", () => {
    assert.equal(countryFrom("en-GB", ["nb-NO"]), "GB");
    assert.equal(countryFrom("en", ["en-IE", "en"]), "IE");
    assert.equal(countryFrom("fr", ["fr"]), "FR");
    assert.equal(countryFrom("", []), "");
    assert.equal(countryFrom("nonsense tag", ["nb"]), "NO");
  });
});
