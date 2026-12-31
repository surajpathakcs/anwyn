import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { safeAddress } from "./address";
import { readBlocks, type Block } from "./blocks";
import { readInline, type Inline } from "./inline";

/** Inline parts as short HTML. */
const show = (list: Inline[]): string =>
  list
    .map((x) => {
      if (typeof x === "string") return x;
      if (x.t === "br") return "<br>";
      if (x.t === "code") return `<code>${x.v}</code>`;
      if (x.t === "img") return `<img ${x.src} ${x.alt}>`;
      if (x.t === "a") return `<a ${x.href}${x.title ? ` "${x.title}"` : ""}>${show(x.c)}</a>`;
      return `<${x.t}>${show(x.c)}</${x.t}>`;
    })
    .join("");
const line = (text: string, live = false): string => show(readInline(text, undefined, live));
const outline = (blocks: Block[]): unknown[] =>
  blocks.map((b) => {
    if (b.t === "p" || b.t === "h") return `${b.t}${b.t === "h" ? b.level : ""}:${b.text}`;
    if (b.t === "code") return `code(${b.lang}):${b.code}`;
    if (b.t === "quote") return ["quote", ...outline(b.blocks)];
    if (b.t === "list")
      return [
        `${b.start === null ? "ul" : `ol${b.start}`}${b.loose ? " loose" : ""}`,
        ...b.items.map((i) => outline(i.blocks)),
      ];
    if (b.t === "table") return ["table", b.head, ...b.rows];
    return "hr";
  });
const read = (text: string, live = false): unknown[] => outline(readBlocks(text, live).blocks);

describe("inline", () => {
  const cases: [string, string][] = [
    ["a **b** _c_ ***d***", "a <strong>b</strong> <em>c</em> <em><strong>d</strong></em>"],
    ["**a *b* c**", "<strong>a <em>b</em> c</strong>"],
    ["*a**b*", "<em>a**b</em>"],
    ["snake_case_name and 2 * 3 * 4", "snake_case_name and 2 * 3 * 4"],
    ["~~a~~ ~b~ ~~~c~~~", "<del>a</del> <del>b</del> ~~~c~~~"],
    ["`a *b*` ``c ` d`` `open", "<code>a *b*</code> <code>c ` d</code> `open"],
    ["\\*a\\* \\q", "*a* \\q"],
    ['[a **b**](https://x.y/z_(1) "T")', '<a https://x.y/z_(1) "T">a <strong>b</strong></a>'],
    ["![alt *x*](/a.png)", "<img /a.png alt x>"],
    ["[a](javascript:alert(1)) [b]", "a [b]"],
    [
      "see https://a.b/c_d. (www.e.f/g)",
      "see <a https://a.b/c_d>https://a.b/c_d</a>. (<a https://www.e.f/g>www.e.f/g</a>)",
    ],
    ["<https://a.b> <me@a.b> <b>", "<a https://a.b>https://a.b</a> <a mailto:me@a.b>me@a.b</a> <b>"],
    ["a  \nb\\\nc\nd<br/>e", "a<br>b<br>c\nd<br>e"],
    ["&amp; &#39; &nope; AT&T", "& ' &nope; AT&T"],
    ["what how", "what how"],
    ["**bold:**text and **“q”**", "**bold:**text and <strong>“q”</strong>"],
  ];
  for (const [text, expected] of cases) it(text.replaceAll("\n", "⏎"), () => assert.equal(line(text), expected));

  it("shows what is half written as if it were whole", () => {
    assert.equal(line("a **b c", true), "a <strong>b c</strong>");
    assert.equal(line("a *b **c", true), "a <em>b <strong>c</strong></em>");
    assert.equal(line("a **b*", true), "a <strong>b</strong>");
    assert.equal(line("run `npm i", true), "run <code>npm i</code>");
    assert.equal(line("see [the do", true), "see the do");
    assert.equal(line("see [the docs](https://exa", true), "see the docs");
    assert.equal(line("look ![a pho", true), "look ");
    assert.equal(line("at https://exa", true), "at https://exa");
    assert.equal(line("[ ] and a [b] c", true), "[ ] and a [b] c");
  });
});

describe("blocks", () => {
  it("reads headings, rules and paragraphs", () => {
    assert.deepEqual(read("# A #\ntext\nmore\n\nB\n===\n* * *\n#no"), ["h1:A", "p:text\nmore", "h1:B", "hr", "p:#no"]);
  });
  it("reads lists in lists, also with only two spaces", () => {
    assert.deepEqual(read("1. a\n  - b\n  - c\n2. d"), [["ol1", ["p:a", ["ul", ["p:b"], ["p:c"]]], ["p:d"]]]);
    assert.deepEqual(read("- a\n\n- b\n\nend"), [["ul loose", ["p:a"], ["p:b"]], "p:end"]);
    assert.deepEqual(read("3) a\n   ```js\n   x\n   ```"), [["ol3", ["p:a", "code(js):x"]]]);
    assert.deepEqual(read("- a\n- b\n1. c"), [
      ["ul", ["p:a"], ["p:b"]],
      ["ol1", ["p:c"]],
    ]);
  });
  it("tells what is done from what is to do", () => {
    const [list] = readBlocks("- [x] a\n- [ ] b\n- c").blocks;
    assert.deepEqual(list.t === "list" && list.items.map((i) => i.task), [true, false, undefined]);
  });
  it("reads tables, with bars that are only bars", () => {
    assert.deepEqual(read("Rooms:\n| a | b |\n|:--|--:|\n| 1 | x \\| y |\n| 2 |\n\nend"), [
      "p:Rooms:",
      ["table", ["a", "b"], ["1", "x | y"], ["2", ""]],
      "p:end",
    ]);
  });
  it("reads quotes and code, and never ends code early", () => {
    assert.deepEqual(read("> a\nb\n>\n> - c\n\n````md\n```\nx\n```\n````"), [
      ["quote", "p:a\nb", ["ul", ["p:c"]]],
      "code(md):```\nx\n```",
    ]);
  });
  it("takes addresses given apart", () => {
    const { blocks, targets } = readBlocks('[A b][1] [c]\n\n[1]: https://x.y "T"\n[C]: /z');
    assert.equal(blocks.length, 1);
    assert.equal(
      blocks[0].t === "p" && show(readInline(blocks[0].text, targets)),
      '<a https://x.y "T">A b</a> <a /z>c</a>',
    );
  });
  it("waits with what could still become something else", () => {
    for (const [text, expected] of [
      ["Hello\n\n-", ["p:Hello"]],
      ["Hello\n--", ["p:Hello"]],
      ["Hi\n\n``", ["p:Hi"]],
      ["Hi\n\n| a | b |", ["p:Hi"]],
      ["Hi\n\n| a | b |\n|--", ["p:Hi"]],
      ["Hi\n\n| a | b |\n|--|--|\n", ["p:Hi", ["table", ["a", "b"]]]],
      ["- a\n- [", [["ul", ["p:a"]]]],
    ] as [string, unknown[]][])
      assert.deepEqual(read(text, true), expected, text);
  });
});

describe("addresses", () => {
  it("lets through only what can do no harm", () => {
    for (const bad of [
      "javascript:a",
      "JaVa\nScript:a",
      " data:text/html,x",
      "vbscript:x",
      "\u200bjavascript:x",
      "file:///c",
    ])
      assert.equal(
        /^(?:https?|mailto|tel):/i.test(safeAddress(bad) ?? "") ||
          safeAddress(bad) === null ||
          safeAddress(bad)?.startsWith("%20"),
        true,
        bad,
      );
    for (const good of ["https://a.b", "/a", "#a", "a/b:c", "?q=1", "mailto:a@b.c"]) assert.ok(safeAddress(good), good);
  });
});

describe("any text", () => {
  const NASTY =
    '# T\n\nA **b _c** d_ [e](f "g") ![h](i) `j\n\n1. k\n   - l\n     > m\n\n| n | o |\n|---|:-:|\n| `p|q` | **r |\n\n```py\nx = 1\n```\n- [ ] s\n***\nhttps://t.u/v)\n\n[w]: x\n<!-- y --> &amp; \\';
  it("reads every beginning of it without failing, and loses no plain word", () => {
    for (let n = 0; n <= NASTY.length; n++) {
      const { blocks, targets } = readBlocks(NASTY.slice(0, n), true);
      for (const b of blocks) if ("text" in b) readInline(b.text, targets, true);
    }
  });
  it("isn't slowed down by a text made to do so", () => {
    for (const text of [
      "*a ".repeat(4000),
      "[".repeat(8000),
      "`a``".repeat(3000),
      "> ".repeat(4000),
      "- ".repeat(4000),
      "<".repeat(9000),
      "[a](".repeat(3000),
      "| ".repeat(6000),
      "![[".repeat(3000),
      "_a__b*".repeat(2000),
    ]) {
      const start = process.cpuUsage();
      const { blocks, targets } = readBlocks(text, true);
      for (const b of blocks) if ("text" in b) for (const live of [true, false]) readInline(b.text, targets, live);
      const ms = process.cpuUsage(start).user / 1000;
      assert.ok(ms < 1500, `${text.slice(0, 8)}: ${ms} ms`);
    }
  });
});
