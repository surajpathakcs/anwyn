import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { caretOf, editOf, type Erased } from "../internal/typed-text";
import { fill, fillWith } from "./fill";
import { guideOf, held, maskFor, plainOf, readMask, write, type Mask } from "./mask";

const SORT = "99-99-99";
const BOOKING = "aa-9999";

/** Does an edit the way a browser would, with the caret and the selection at the bars. Gives the field after it. */
function after(mask: Mask, plain: string, field: string, put: string, erased: Erased = null, pad = false): string {
  const was = write(maskFor(mask, plain), plain);
  assert.equal(field.replaceAll("|", ""), was.text, "the field as it is");
  const from = field.indexOf("|");
  const to = field.lastIndexOf("|") - (field.lastIndexOf("|") > from ? 1 : 0);
  const [start, end] =
    from === to && erased ? (erased === "back" ? [Math.max(0, from - 1), to] : [from, to + 1]) : [from, to];
  const now = was.text.slice(0, start) + put + was.text.slice(end);
  const next = fillWith(mask, plain, editOf(was, now, start + put.length, from === to ? erased : null), { pad });
  const shown = write(maskFor(mask, next.plain), next.plain);
  const at = caretOf(shown, next.caret);
  return `${shown.text.slice(0, at)}|${shown.text.slice(at)}${next.refused === null ? "" : ` !${next.refused}`}`;
}

describe("the mask", () => {
  it("reads 9, a, * and escapes", () => {
    assert.deepEqual(
      readMask("\\99a*\\").map((cell) => cell.kind ?? cell.char),
      ["9", "digit", "letter", "either", "\\"],
    );
  });
  it("is written as far as it's filled, and whole at the end", () => {
    assert.equal(write(readMask("(99) 9%"), "").text, "");
    assert.equal(write(readMask("(99) 9%"), "12").text, "(12");
    assert.equal(write(readMask("(99) 9%"), "123").text, "(12) 3%");
    assert.equal(write(readMask("(99) 9%"), "123").complete, true);
    assert.equal(write(readMask("---"), "").complete, false);
  });
  it("the guide is the rest", () => {
    const cells = readMask(BOOKING);
    assert.equal(guideOf(cells, 0), "AA-0000");
    assert.equal(guideOf(cells, write(cells, "ab1").next), "000");
    assert.equal(guideOf(readMask("99/99"), 2, "MM/YY"), "/YY");
    assert.equal(guideOf(readMask("99/99"), 1, "MM"), "M/00");
  });
  it("keeps only what it can hold", () => {
    assert.equal(held(readMask(SORT), "12ab34567"), "123456");
    assert.equal(plainOf("٣"), "3");
    assert.equal(plainOf("７"), "7");
    assert.equal(plainOf("𝟗"), "9");
  });
});

describe("typing", () => {
  it("steps over what the mask writes", () => {
    assert.equal(after(SORT, "", "|", "1"), "1|");
    assert.equal(after(SORT, "12", "12|", "3"), "12-3|");
    assert.equal(after(SORT, "12", "12|", "-"), "12|");
    assert.equal(after("+44 99", "", "|", "4"), "+44 4|");
  });
  it("in the middle, the rest moves along", () => {
    assert.equal(after(SORT, "1234", "1|2-34", "9"), "19|-23-4");
    assert.equal(after(SORT, "1234", "12-|34", "9"), "12-9|3-4");
  });
  it("refuses what doesn't fit, and what there's no room for", () => {
    assert.equal(after(SORT, "12", "12|", "x"), "12| !x");
    assert.equal(after(SORT, "123456", "12|-34-56", "9"), "12|-34-56 !9");
    assert.equal(after(BOOKING, "", "|", "1"), "| !1");
    assert.equal(after(BOOKING, "ab1", "a|b-1", "9"), "a|b-1 !9");
  });
  it("over a selection", () => {
    assert.equal(after(SORT, "123456", "1|2-34-5|6", "9"), "19|-6");
    assert.equal(after(SORT, "123456", "|12-34-56|", "9"), "9|");
    assert.equal(after(SORT, "1234", "12|-|34", "9"), "12-9|3-4");
  });
});

describe("erasing", () => {
  it("goes past what the mask writes to the character beyond it", () => {
    assert.equal(after(SORT, "1234", "12-|34", "", "back"), "1|3-4");
    assert.equal(after(SORT, "1234", "12|-34", "", "forward"), "12|-4");
    assert.equal(after("(99)", "12", "(12)|", "", "back"), "(1|");
    assert.equal(after("(99)", "12", "(|12)", "", "back"), "(|12)");
  });
  it("cuts a part out", () => {
    assert.equal(after(SORT, "123456", "1|2-34|-56", ""), "1|5-6");
    assert.equal(after(SORT, "123456", "|12-34-56|", ""), "|");
  });
  it("leaves a gap where nothing else fits, and it can be filled again", () => {
    assert.equal(after(BOOKING, "ab1234", "ab|-1234", "", "back"), "a|_-1234");
    assert.equal(after(BOOKING, "a1234", "a|_-1234", "c"), "ac|-1234");
    assert.equal(after(BOOKING, "a1234", "a_|-1234", "c"), "ac|-1234");
    assert.equal(after(BOOKING, "a1234", "a_-|1234", "", "back"), "|__-1234");
    assert.equal(write(readMask(BOOKING), "a1234").complete, false);
  });
});

describe("pasting", () => {
  it("takes any other way of writing it", () => {
    for (const text of ["123456", "12 34 56", "12.34.56", " 12-34-56\n", "１２３４５６"]) {
      assert.equal(after(SORT, "", "|", text), "12-34-56|", text);
    }
    assert.equal(after(BOOKING, "", "|", "AB1234"), "AB-1234|");
    assert.equal(after("+44 99", "", "|", "+44 12"), "+44 12|");
    assert.equal(after("+44 99", "", "|", "12"), "+44 12|");
  });
  it("into the middle, if there is room for all of it", () => {
    assert.equal(after(SORT, "1256", "12-|56", "3 4"), "12-34|-56");
    assert.equal(after(SORT, "12345", "12|-34-5", "99"), "12|-34-5 !99");
  });
  it("leaves out words around it, and refuses one that doesn't fit as a whole", () => {
    assert.equal(after(SORT, "", "|", "sort 12-34-56"), "12-34-56|");
    assert.equal(after(SORT, "", "|", "12-34-567"), "| !12-34-567");
    assert.equal(after("99/99", "", "|", "12/2027"), "| !12/2027");
    assert.equal(after("99/99", "", "|", "1/27"), "| !1/27", "it can't tell which digit is missing");
    assert.equal(after(BOOKING, "", "|", "ref AB-1234"), "| !ref AB-1234");
  });
  it("knows the digits the mask begins with, however they're written", () => {
    const uk = "+44 9999 999999";
    for (const text of ["+441234567890", "+44 1234 567890", "441234567890", "1234567890", "(+44) 1234-567890"]) {
      assert.equal(after(uk, "", "|", text), "+44 1234 567890|", text);
    }
    assert.equal(after(uk, "", "|", "01234567890"), "| !01234567890");
    assert.equal(after(uk, "", "|", "+331234567890"), "| !+331234567890");
    const us = "+1 (999) 999-9999";
    for (const text of ["15551234567", "+1 555 123 4567", "555-123-4567", "+15551234567"]) {
      assert.equal(after(us, "", "|", text), "+1 (555) 123-4567|", text);
    }
    assert.equal(after(us, "1", "+1 (1|", "555"), "+1 (155) 5|", "a part is only a part");
  });
  it("pads a short group where it's asked to", () => {
    assert.equal(after("99/99", "", "|", "1/27", null, true), "01/27|");
    assert.equal(after("99/99", "1", "1|", "/", null, true), "01|");
    assert.equal(after("99/99", "1", "1|", "/"), "1| !/");
    assert.equal(after("99/99", "12", "12|", "/", null, true), "12|");
    assert.equal(after("99/99", "", "|", "12/2027", null, true), "| !12/2027");
    assert.equal(after("99:99", "", "|", "9:05", null, true), "09:05|");
  });
  it("a whole word again, as phones do", () => {
    assert.equal(after(BOOKING, "ab", "|ab|", "abc"), "ab| !c");
    assert.equal(after(BOOKING, "ab", "|ab|", "ab1"), "ab-1|");
  });
});

describe("a mask that depends on what's typed", () => {
  const card = (plain: string): string => (/^3[47]/.test(plain) ? "9999 999999 99999" : "9999 9999 9999 9999");
  it("changes its shape under the caret", () => {
    assert.equal(after(card, "3", "3|", "4"), "34|");
    assert.equal(after(card, "", "|", "341234567890123"), "3412 345678 90123|");
    assert.equal(after(card, "34123456", "3|412 3456", "", "forward"), "3|123 456");
    assert.equal(after(card, "3123456789", "3|123 4567 89", "4"), "34|12 345678 9");
  });
  it("may grow when it's full", () => {
    const grows = (plain: string): string => (plain.length > 4 ? "99-9999" : "99-99");
    assert.equal(after(grows, "1234", "12-34|", "5"), "12-345|");
  });
});

it("the beginning may be typed by hand, if it starts with a mark", () => {
  const cells = readMask("+44 9999");
  let [plain, gone] = ["", 0];
  for (const text of "+44 4412") {
    const next = fill(cells, plain, { start: plain.length, end: plain.length, text }, { gone });
    [plain, gone] = [next.plain, next.gone];
    assert.equal(next.refused, null, text);
  }
  assert.equal(plain, "4412");
});

it("fill never loses a character that isn't in the edit", () => {
  const cells = readMask(BOOKING);
  for (let at = 0; at <= 5; at++) {
    const { plain } = fill(cells, "ab123", { start: at, end: at, text: "é9?" });
    assert.equal(plain.replace(/[é9]/g, ""), "ab123", `at ${at}`);
  }
});
