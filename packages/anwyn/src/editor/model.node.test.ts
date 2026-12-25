import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  after,
  backAtStart,
  editOf,
  insertBlocks,
  insertText,
  onAtEnd,
  remove,
  slice,
  split,
  styleAt,
  type Edit,
} from "./edit";
import { fit } from "./room";
import { flip, indent, kindOf, linkAt, markdown, marksOf, setLink, setMark, toggleKind } from "./form";
import {
  EMPTY,
  MARKS,
  block,
  caret,
  faultOf,
  isBefore,
  lengthOf,
  sizeOf,
  spanOf,
  textOf,
  tidy,
  type Block,
  type Doc,
  type Kind,
  type Mark,
  type Point,
  type Run,
  type Selection,
  type Span,
  type State,
} from "./model";
import { pastOf } from "./past";

/** "h2:Hello", "ul1:deeper", with *bold* and [linked](x). */
function doc(...lines: string[]): Doc {
  return tidy(
    lines.map((line) => {
      const [, kind, depth, text] = /^(p|h2|h3|quote|code|ul|ol)(\d?):([^]*)$/.exec(line) ?? [];
      const runs = kind === "code" ? [run(text)] : text.split(/(\*[^*]+\*|\[[^\]]+\]\([^)]+\))/).map(read);
      return block(kind as Kind, runs, Number(depth || 0));
    }),
  );
}
const run = (text: string, marks: Mark[] = [], link: string | null = null): Run => ({ text, marks, link });
function read(part: string): Run {
  if (part.startsWith("*")) return run(part.slice(1, -1), ["bold"]);
  const [, text, link] = /^\[(.+)\]\((.+)\)$/.exec(part) ?? [];
  return text ? run(text, [], link) : run(part);
}
/** The same way back, with | for the caret. */
function show(all: Doc, at?: Point): string[] {
  return all.map((one, i) => {
    const text = one.runs.map(({ text: own, marks, link }) => {
      const inner = marks.length > 0 ? `*${own}*` : own;
      return link === null ? inner : `[${inner}](${link})`;
    });
    const words = at?.block === i ? `${textOf(one).slice(0, at.at)}|${textOf(one).slice(at.at)}` : text.join("");
    return `${one.kind}${one.depth || ""}:${words}`;
  });
}
const shown = (edit: Edit): string[] => show(edit.doc, edit.caret);
const at = (index: number, letter: number): Point => ({ block: index, at: letter });
const here = (index: number, letter: number): Span => ({ from: at(index, letter), to: at(index, letter) });
const all = { kind: () => true, mark: () => true };

describe("Enter", () => {
  const cases: [string, Doc, Span, string[]][] = [
    ["cuts a paragraph", doc("p:onetwo"), here(0, 3), ["p:one", "p:|two"]],
    ["leaves a heading at its end", doc("h2:Title"), here(0, 5), ["h2:Title", "p:|"]],
    ["cuts a heading in its middle", doc("h2:Title"), here(0, 2), ["h2:Ti", "h2:|tle"]],
    ["puts a plain line above a heading", doc("h2:Title"), here(0, 0), ["p:", "h2:|Title"]],
    ["makes another item", doc("ul:a", "ul1:b"), here(1, 1), ["ul:a", "ul1:b", "ul1:|"]],
    ["on an empty deep item goes out by one", doc("ul:a", "ul1:"), here(1, 0), ["ul:a", "ul:|"]],
    ["on an empty item leaves the list", doc("ul:a", "ul:"), here(1, 0), ["ul:a", "p:|"]],
    ["on an empty line of a quote leaves it", doc("quote:a", "quote:"), here(1, 0), ["quote:a", "p:|"]],
    ["in code is a new line", doc("code:ab"), here(0, 2), ["code:ab\n|"]],
    ["twice at the end of code leaves it", doc("code:ab\n"), here(0, 3), ["code:ab", "p:|"]],
    ["takes what's selected", doc("p:one", "p:two"), { from: at(0, 1), to: at(1, 2) }, ["p:o", "p:|o"]],
  ];
  for (const [name, was, span, want] of cases) it(name, () => assert.deepEqual(shown(split(was, span)), want));
});

describe("Backspace and Delete at the edges", () => {
  const cases: [string, Edit, string[]][] = [
    ["an item is first made plain", backAtStart(doc("ul:a", "ul:b"), 1), ["ul:a", "p:|b"]],
    ["then it joins the item before", backAtStart(doc("ul:a", "p:b"), 1), ["ul:a|b"]],
    ["what hung on it comes up", backAtStart(doc("ul:a", "ul1:b", "ul2:c"), 1), ["ul:a", "p:|b", "ul:c"]],
    ["a paragraph joins a heading", backAtStart(doc("h2:a", "p:b"), 1), ["h2:a|b"]],
    ["an empty line goes, and the heading stays one", backAtStart(doc("p:", "h2:b"), 1), ["h2:|b"]],
    ["the first heading becomes plain", backAtStart(doc("h2:b"), 0), ["p:|b"]],
    ["the first paragraph stays", backAtStart(doc("p:b"), 0), ["p:|b"]],
    ["code becomes plain, line for line", backAtStart(doc("code:a\nb"), 0), ["p:|a\nb"]],
    ["Delete brings the next one in", onAtEnd(doc("p:a", "ul:b"), 0), ["p:a|b"]],
    ["Delete on an empty line takes the line", onAtEnd(doc("p:", "ul:b"), 0), ["ul:|b"]],
    ["Delete at the very end does nothing", onAtEnd(doc("p:a"), 0), ["p:a|"]],
    [
      "a selection keeps the form it began in",
      remove(doc("h2:one", "p:x", "ul:two"), { from: at(0, 1), to: at(2, 1) }),
      ["h2:o|wo"],
    ],
    ["all of a text leaves a plain line", remove(doc("h2:one", "ul:two"), { from: at(0, 0), to: at(1, 3) }), ["p:|"]],
    ["marks don't get into code", onAtEnd(doc("code:a", "p:*b*"), 0), ["code:a|b"]],
  ];
  for (const [name, got, want] of cases) it(name, () => assert.deepEqual(shown(got), want));
});

describe("typing", () => {
  it("goes on as the letter before it, but not with a link at its end", () => {
    assert.deepEqual(styleAt(doc("p:a*b*c"), at(0, 2)).marks, ["bold"]);
    assert.deepEqual(styleAt(doc("p:a*b*c"), at(0, 1)).marks, []);
    assert.deepEqual(styleAt(doc("p:*b*c"), at(0, 0)).marks, ["bold"]);
    assert.equal(styleAt(doc("p:[abc](x)"), at(0, 2)).link, "x");
    assert.equal(styleAt(doc("p:[abc](x)"), at(0, 3)).link, null);
    assert.equal(styleAt(doc("p:[abc](x)"), at(0, 0)).link, null);
  });
  it("on a new line goes on as the line before", () => {
    const text = tidy([block("p", [run("a", ["bold"]), run("\n", ["bold"])])]);
    assert.deepEqual(text[0].runs[1], run("\n"));
    assert.deepEqual(styleAt(text, at(0, 2)).marks, ["bold"]);
    assert.deepEqual(styleAt(doc("p:*a*\nb"), at(0, 2)).marks, []);
    assert.deepEqual(styleAt(doc("p:*a*\nb"), at(0, 1)).marks, ["bold"]);
  });
  it("over a selection looks like what it replaced", () => {
    const got = insertText(doc("p:a*bold*c"), { from: at(0, 1), to: at(0, 5) }, "x");
    assert.deepEqual(show(got.doc), ["p:a*x*c"]);
  });
  it("finds what was changed, by the caret where letters are alike", () => {
    assert.deepEqual(editOf("aaa", "aaaa", 2), { from: 1, to: 1, text: "a" });
    assert.deepEqual(editOf("hello", "help", 4), { from: 3, to: 5, text: "p" });
    assert.deepEqual(editOf("same", "same", 2), { from: 2, to: 2, text: "" });
  });
});

describe("pasting blocks", () => {
  const cases: [string, Doc, Span, Doc, string[]][] = [
    ["letters go in a line", doc("h2:ab"), here(0, 1), doc("p:X"), ["h2:aX|b"]],
    ["a whole item in an empty line is an item", doc("p:"), here(0, 0), doc("ul:X"), ["ul:X|"]],
    ["and only letters in the middle of a line", doc("p:ab"), here(0, 1), doc("h2:X"), ["p:aX|b"]],
    ["blocks cut the line in two", doc("p:ab"), here(0, 1), doc("p:X", "h2:Y", "p:Z"), ["p:aX", "h2:Y", "p:Z|b"]],
    [
      "plain lines in a list are items",
      doc("ul:a", "ul1:"),
      here(1, 0),
      doc("p:X", "p:Y"),
      ["ul:a", "ul1:X", "ul1:Y|"],
    ],
    [
      "items go as deep as where they're put",
      doc("ul:a", "ul1:"),
      here(1, 0),
      doc("ol:X", "ol1:Y"),
      ["ul:a", "ol1:X", "ol2:Y|"],
    ],
    ["code takes only the text", doc("code:ab"), here(0, 1), doc("h2:X", "p:*Y*"), ["code:aX\nY|b"]],
  ];
  for (const [name, was, span, what, want] of cases) {
    it(name, () => assert.deepEqual(shown(insertBlocks(was, span, what)), want));
  }
  it("fits in the room there is, and never cuts a letter in half", () => {
    assert.deepEqual(show(fit(doc("p:abc", "p:def"), 4)), ["p:abc", "p:d"]);
    assert.deepEqual(show(fit(doc("p:a🌿b"), 2)), ["p:a"]);
    assert.deepEqual(show(fit(doc("p:abc"), 0)), ["p:"]);
  });
});

describe("marks, links and forms", () => {
  const sel = (from: Point, to: Point): Selection => ({ anchor: from, focus: to });
  it("a mark is on only if all of the selection has it", () => {
    assert.deepEqual(marksOf(doc("p:*ab* *cd*"), sel(at(0, 0), at(0, 5))), ["bold"]);
    assert.deepEqual(marksOf(doc("p:*ab*cd"), sel(at(0, 0), at(0, 3))), []);
    assert.deepEqual(marksOf(doc("p:*ab*", "p:", "h2:*c*"), sel(at(0, 0), at(2, 1))), ["bold"]);
  });
  it("a link is found from both of its ends, and through its marks", () => {
    const text = tidy([block("p", [run("a "), run("b", ["bold"], "x"), run("c", [], "x"), run("d", [], "y")])]);
    assert.deepEqual(linkAt(text, at(0, 3)), { from: at(0, 2), to: at(0, 4), link: "x" });
    assert.equal(linkAt(text, at(0, 2))?.link, "x");
    assert.equal(linkAt(text, at(0, 5))?.link, "y");
    assert.equal(linkAt(text, at(0, 1)), null);
  });
  it("a form is put on and taken off, and not on a line that's only reached", () => {
    const on = toggleKind(doc("p:a", "h2:b", "p:c"), sel(at(0, 0), at(2, 0)), "ul");
    assert.deepEqual(show(on.doc), ["ul:a", "ul:b", "p:c"]);
    assert.equal(kindOf(on.doc, sel(at(0, 0), at(1, 1))), "ul");
    assert.deepEqual(show(toggleKind(on.doc, caret(at(0, 0)), "ul").doc), ["p:a", "ul:b", "p:c"]);
    assert.deepEqual(show(toggleKind(doc("ul:a", "ul1:b"), caret(at(1, 0)), "ol").doc), ["ul:a", "ol1:b"]);
  });
  it("several lines become one piece of code, with the selection on the same letters", () => {
    const got = toggleKind(doc("p:ab", "p:c*d*", "p:e"), sel(at(0, 1), at(1, 2)), "code");
    assert.deepEqual(show(got.doc), ["code:ab\ncd", "p:e"]);
    assert.deepEqual(got.sel, sel(at(0, 1), at(0, 5)));
  });
  it("an item goes in under the one before, and takes its own along", () => {
    const list = doc("ul:a", "ul:b", "ul1:c", "ul:d");
    const inside = indent(list, caret(at(1, 0)), 1);
    assert.deepEqual(inside && show(inside), ["ul:a", "ul1:b", "ul2:c", "ul:d"]);
    assert.deepEqual(inside && indent(inside, caret(at(1, 0)), -1), list);
    assert.equal(indent(list, caret(at(0, 0)), 1), null);
    assert.equal(indent(list, caret(at(0, 0)), -1), null);
    assert.equal(indent(doc("p:a"), caret(at(0, 0)), 1), null);
  });
});

describe("Markdown as you type", () => {
  const typed = (line: string): string[] | null => {
    const was = doc("p:");
    const text = insertText(was, here(0, 0), line);
    const got = markdown(text.doc, text.caret, all);
    return got && shown(got);
  };
  it("reads what begins a line", () => {
    assert.deepEqual(typed("# "), ["h2:|"]);
    assert.deepEqual(typed("## "), ["h3:|"]);
    assert.deepEqual(typed("- "), ["ul:|"]);
    assert.deepEqual(typed("1. "), ["ol:|"]);
    assert.deepEqual(typed("> "), ["quote:|"]);
    assert.deepEqual(typed("```"), ["code:|"]);
    for (const line of ["2. ", "a# ", "-", "#### ", " - "]) assert.equal(typed(line), null, line);
  });
  it("reads pairs, and what follows is plain", () => {
    const text = tidy([block("p", [run("so **very** good")])]);
    const got = markdown(text, at(0, 11), all);
    assert.deepEqual(got && show(got.doc), ["p:so *very* good"]);
    assert.deepEqual(got?.caret, at(0, 7));
    assert.deepEqual(got.style?.marks, []);
    const code = markdown(tidy([block("p", [run("run `npm i`")])]), at(0, 11), all);
    assert.deepEqual(code?.doc[0].runs[1], run("npm i", ["code"]));
    for (const line of ["2**3**", "** a**", "****", "``", "a`b`"]) assert.equal(typed(line), null, line);
  });
  it("only what's allowed", () => {
    const none = { kind: () => false, mark: () => false };
    assert.equal(markdown(doc("p:- "), at(0, 2), none), null);
    assert.equal(markdown(tidy([block("p", [run("**a**")])]), at(0, 5), none), null);
  });
});

/** Always the same numbers from the same seed. */
function dice(seed: number): (sides: number) => number {
  let state = seed;
  return (sides) => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * sides);
  };
}

describe("thousands of random edits", () => {
  const KINDS: Kind[] = ["p", "h2", "h3", "quote", "code", "ul", "ol"];
  const TEXTS = ["a", "word ", "🌿", "\n", "**b**", "- ", " ", "é"];
  /** To see that nothing old is ever written in. */
  const freeze = (text: Doc): Doc => {
    for (const one of text) {
      for (const it of one.runs) Object.freeze(Object.freeze(it).marks);
      Object.freeze(one.runs);
      Object.freeze(one);
    }
    return Object.freeze(text);
  };
  for (let seed = 1; seed <= 40; seed++) {
    it(`stay sound and are undone exactly (${seed})`, () => {
      const roll = dice(seed * 7919);
      const point = (text: Doc): Point => {
        const index = roll(text.length);
        return at(index, [0, sizeOf(text[index]), roll(sizeOf(text[index]) + 1)][roll(3)]);
      };
      const some = (): Doc =>
        tidy(
          Array.from({ length: 1 + roll(4) }, (): Block => {
            const runs = Array.from({ length: roll(4) }, () =>
              run(
                TEXTS[roll(TEXTS.length)],
                MARKS.filter(() => roll(4) === 0),
                roll(5) === 0 ? "https://a.b/" : null,
              ),
            );
            return block(KINDS[roll(KINDS.length)], runs, roll(4));
          }),
        );
      const past = pastOf();
      const states: State[] = [{ doc: freeze(EMPTY), sel: caret(at(0, 0)), style: null }];
      for (let i = 0; i < 250; i++) {
        const was = states[states.length - 1];
        const { doc: text } = was;
        const sel = { anchor: point(text), focus: roll(2) ? point(text) : was.sel.focus };
        const span = spanOf(sel);
        const mark = MARKS[roll(MARKS.length)];
        const alone = (next: Doc | null): Edit => ({ doc: next ?? text, caret: span.from });
        const acts: (() => Edit)[] = [
          () => insertText(text, span, TEXTS[roll(TEXTS.length)]),
          () => insertText(text, span, "x", { marks: flip([], mark), link: null }),
          () => remove(text, span),
          () => split(text, span),
          () => backAtStart(text, span.from.block),
          () => onAtEnd(text, span.from.block),
          () => insertBlocks(text, span, some()),
          () => insertBlocks(text, span, slice(text, spanOf({ anchor: point(text), focus: point(text) }))),
          () => alone(setMark(text, span, mark, roll(2) === 0)),
          () => alone(setLink(text, span, roll(2) ? "/x" : null)),
          () => alone(indent(text, sel, roll(2) ? 1 : -1)),
          () => {
            const next = toggleKind(text, sel, KINDS[roll(KINDS.length)]);
            assert.ok(sizeOf(next.doc[next.sel.focus.block]) >= next.sel.focus.at);
            return { doc: next.doc, caret: next.sel.focus };
          },
          () => markdown(text, span.from, all) ?? alone(null),
        ];
        const { doc: next, caret: to } = acts[roll(acts.length)]();
        assert.equal(faultOf(next), null);
        assert.ok(to.block < next.length && to.at >= 0 && to.at <= sizeOf(next[to.block]), "the caret is in the text");
        past.add(was, "other", 0);
        states.push({ doc: freeze(next), sel: caret(to), style: null });
      }
      const [first] = states;
      const last = states[states.length - 1];
      const copy = structuredClone(states.map((state) => state.doc));
      let now = last;
      for (let i = states.length - 2; i >= 0; i--) {
        const old = past.back(now);
        assert.ok(old);
        now = old;
        assert.deepEqual(now.doc, copy[i]);
      }
      assert.equal(now, first);
      assert.equal(past.back(now), null);
      for (let next = past.on(now); next; next = past.on(now)) now = next;
      assert.deepEqual(now.doc, last.doc);
    });
  }

  it("what's cut out and put back again is the same text", () => {
    const roll = dice(11);
    const text = doc("h2:Title", "p:one *two* three", "ul:a", "ul1:b", "ul:c", "code:x\ny", "quote:end");
    for (let i = 0; i < 300; i++) {
      const point = (): Point => at(roll(text.length), roll(9));
      const span = spanOf({ anchor: point(), focus: point() });
      if (text.some((one, n) => [span.from, span.to].some((end) => end.block === n && end.at > sizeOf(one)))) continue;
      if (!isBefore(span.from, span.to)) continue;
      const gone = remove(text, span);
      const back = insertBlocks(gone.doc, { from: gone.caret, to: gone.caret }, slice(text, span));
      assert.equal(
        lengthOf(back.doc),
        lengthOf(text) + (back.doc.length < text.length ? text.length - back.doc.length : 0),
      );
      const words = (some: Doc): string => some.map(textOf).join("").replace(/\n/g, "");
      assert.equal(words(back.doc), words(text));
    }
  });
});

describe("undo", () => {
  const state = (text: string): State => ({ doc: doc(`p:${text}`), sel: caret(at(0, text.length)), style: null });
  it("takes back what was typed in one go, and stops at a pause or another act", () => {
    const past = pastOf();
    past.add(state(""), "type", 0);
    past.add(state("a"), "type", 200);
    past.add(state("ab"), "type", 2000);
    past.add(state("abc"), "erase", 2100);
    past.add(state("ab"), "other", 2200);
    const texts = [];
    for (let now: State | null = state("end"); (now = past.back(now));) texts.push(textOf(now.doc[0]));
    assert.deepEqual(texts, ["ab", "abc", "ab", ""]);
  });
  it("a new change ends what could be done again", () => {
    const past = pastOf();
    past.add(state(""), "other", 0);
    past.back(state("a"));
    assert.deepEqual(past.can(), { back: false, on: true });
    past.add(state(""), "other", 0);
    assert.deepEqual(past.can(), { back: true, on: false });
  });
});

it("a place after what was dragged away moves with the text", () => {
  const span = { from: at(0, 2), to: at(2, 1) };
  assert.deepEqual(after(at(0, 1), span), at(0, 1));
  assert.deepEqual(after(at(1, 1), span), at(0, 2));
  assert.deepEqual(after(at(2, 3), span), at(0, 4));
  assert.deepEqual(after(at(4, 3), span), at(2, 3));
});
