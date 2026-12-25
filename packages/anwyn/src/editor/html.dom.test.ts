// The sieve, with a browser's parser and with the server's: what's true of one is true of the other.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readAddress, safeAddress, soleAddress } from "./address";
import { allowing } from "./allow";
import { insertText } from "./edit";
import { MARKS, block, faultOf, tidy, type Doc, type Kind } from "./model";
import { read, readText } from "./read";
import { sieve } from "./sieve";
import { readTokens } from "./tokens";
import { htmlOf, plainOf, treeOf, write } from "./tree";

const all = allowing();
const ways: [string, (html: string) => Doc][] = [
  ["in a browser", (html) => read(html, all)],
  ["on the server", (html) => sieve(readTokens(html), all)],
];

const WORD = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta name=Generator content="Microsoft Word 15">
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Normal</w:View></w:WordDocument></xml><![endif]-->
<style><!-- /* Style Definitions */ p.MsoNormal {margin:0in; font-family:"Calibri",sans-serif;} --></style></head>
<body lang=EN-GB style='tab-interval:.5in'><!--StartFragment-->
<h1><span style='mso-fareast-font-family:"Times New Roman"'>Before you
arrive<o:p></o:p></span></h1>
<p class=MsoNormal><b><span style='color:red'>Breakfast</span></b> is at
<i style='mso-bidi-font-style:normal'>eight</i>.<span style='mso-spacerun:yes'>  </span>See <a href="https://example.com/a?b=1&amp;c=2"><span style='color:#0563C1'>the menu</span></a>.<o:p></o:p></p>
<p class=MsoNormal><o:p>&nbsp;</o:p></p>
<p class=MsoListParagraphCxSpFirst style='text-indent:-.25in;mso-list:l0 level1 lfo1'><![if !supportLists]><span style='font-family:Symbol;mso-bidi-font-family:Symbol'><span style='mso-list:Ignore'>·<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp; </span></span></span><![endif]>Towels<o:p></o:p></p>
<p class=MsoListParagraphCxSpMiddle style='margin-left:1.0in;text-indent:-.25in;mso-list:l0 level2 lfo1'><![if !supportLists]><span style='font-family:"Courier New"'><span style='mso-list:Ignore'>o<span style='font:7.0pt "Times New Roman"'>&nbsp; </span></span></span><![endif]>Large<o:p></o:p></p>
<p class=MsoListParagraphCxSpLast style='text-indent:-.25in;mso-list:l1 level1 lfo2'><![if !supportLists]><span style='mso-list:Ignore'>1.<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp; </span></span><![endif]>Ring<o:p></o:p></p>
<table class=MsoTableGrid><tr><td width=100><p class=MsoNormal>Loft<o:p></o:p></p></td><td><p class=MsoNormal>120<o:p></o:p></p></td></tr></table>
<!--EndFragment--></body></html>`;

const GOOGLE = `<meta charset='utf-8'><meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1a2b"><h1 dir="ltr" style="line-height:1.38;"><span style="font-size:20pt;font-family:Arial,sans-serif;color:#000000;font-weight:400;font-style:normal;text-decoration:none;white-space:pre-wrap;">Before you arrive</span></h1><p dir="ltr"><span style="font-weight:700;font-style:normal;text-decoration:none;white-space:pre-wrap;">Breakfast</span><span style="font-weight:400;white-space:pre-wrap;"> is at </span><span style="font-weight:400;font-style:italic;white-space:pre-wrap;">eight</span><a href="https://example.com/" style="text-decoration:none;"><span style="color:#1155cc;font-weight:400;text-decoration:underline;white-space:pre-wrap;">here</span></a></p><br /><ul style="margin-top:0;"><li dir="ltr" style="list-style-type:disc;" aria-level="1"><p dir="ltr" role="presentation"><span style="font-weight:400;text-decoration:line-through;">Towels</span></p></li><ul><li dir="ltr" aria-level="2"><p dir="ltr" role="presentation"><span style="font-weight:400;">Large</span></p></li></ul></ul></b><br class="Apple-interchange-newline">`;

/** Each has text that should be left, and nothing else. */
const ATTACKS = [
  `<script>alert(1)</script>ok`,
  `<SCRIPT SRC=//evil.example/x.js></SCRIPT>ok`,
  `<scr<script>ipt>alert(1)</scr</script>ipt>ok`,
  `<img src=x onerror=alert(1)>ok`,
  `<img src="x\`\` onerror=alert(1)">ok`,
  `<svg onload=alert(1)>ok</svg>ok`,
  `<svg><style><img src=x onerror=alert(1)></style></svg>ok`,
  `<svg><a xlink:href="javascript:alert(1)"><text x="20" y="20">ok</text></a></svg>ok`,
  `<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">ok`,
  `<form><math><mtext></form><form><mglyph><style></math><img src onerror=alert(1)></style>ok`,
  `<noscript><p title="</noscript><img src=x onerror=alert(1)>">ok</p>`,
  `<template><script>alert(1)</script></template>ok`,
  `<iframe src="javascript:alert(1)"></iframe>ok`,
  `<iframe srcdoc="<script>alert(1)</script>"></iframe>ok`,
  `<object data="javascript:alert(1)"></object><embed src="javascript:alert(1)">ok`,
  `<p onclick="alert(1)" onmouseover=alert(1) style="background:url(javascript:alert(1))">ok</p>`,
  `<p style="x:expression(alert(1))" class="evil" id="evil">ok</p>`,
  `<a href="javascript:alert(1)">ok</a>`,
  `<a href="JaVaScRiPt:alert(1)">ok</a>`,
  `<a href=" javascript:alert(1)">ok</a>`,
  `<a href="java\nscript:alert(1)">ok</a>`,
  `<a href="java&#10;script:alert(1)">ok</a>`,
  `<a href="java&#x09;script&#58;alert(1)">ok</a>`,
  `<a href="&#1;javascript:alert(1)">ok</a>`,
  `<a href="&#x6A&#x61&#x76&#x61&#x73&#x63&#x72&#x69&#x70&#x74&#x3A&#x61&#x6C&#x65&#x72&#x74(1)">ok</a>`,
  `<a href="javascript&amp;#58;alert(1)">ok</a>`,
  `<a href="javascript&amp;colon;alert(1)">ok</a>`,
  `<a href="vbscript:msgbox(1)">ok</a>`,
  `<a href="data:text/html,<script>alert(1)</script>">ok</a>`,
  `<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">ok</a>`,
  `<a href="blob:https://a.b/1">ok</a><a href="file:///etc/passwd">ok</a>`,
  `<a href="\u200bjavascript:alert(1)">ok</a>`,
  `<base href="javascript:alert(1)//"><a href="x:y">ok</a>`,
  `<meta http-equiv="refresh" content="0;url=javascript:alert(1)">ok`,
  `<link rel=stylesheet href="javascript:alert(1)"><style>@import 'javascript:alert(1)';</style>ok`,
  `<input autofocus onfocus=alert(1)><select><option>no</option></select><textarea>no</textarea><button onclick=alert(1)>ok</button>`,
  `<details open ontoggle=alert(1)>ok</details><video><source onerror=alert(1)></video>`,
  `<marquee onstart=alert(1)>ok</marquee>`,
  `<!--><img src=x onerror=alert(1)>-->ok`,
  `<!--[if gte IE 4]><script>alert(1)</script><![endif]-->ok`,
  `<p><custom-el onclick=alert(1)>ok</custom-el></p>`,
  `<div style="display:none">no</div>ok`,
];

/** In a browser each hides what the reader asks for. */
const FORMS = [
  "<p>a</p>",
  ...["localName", "childNodes", "getAttribute", "nodeType", "body"].map(
    (name) => `<form name="${name}">x<input name="${name}"></form><p>b</p>`,
  ),
];

/** Read back by a strict eye: only our tags, and only an href on a link. */
function assertClean(html: string, from: string): void {
  const inert = new DOMParser().parseFromString(html, "text/html").body;
  for (const el of inert.querySelectorAll("*")) {
    assert.match(el.localName, /^(?:p|h2|h3|strong|em|u|s|code|pre|a|ul|ol|li|blockquote|br)$/, from);
    for (const { name, value } of el.attributes) {
      assert.equal(name, "href", from);
      assert.equal(el.localName, "a", from);
      assert.match(new URL(value, "https://a.b/").protocol, /^(?:https?|mailto|tel):$/, from);
    }
  }
}

for (const [where, take] of ways) {
  const kept = (html: string): string => write(take(html));
  describe(`HTML ${where}`, () => {
    it("lets none of the known attacks through", () => {
      for (const attack of ATTACKS) {
        for (const html of [attack, `<p>${attack}</p>`, `<ul><li>${attack}`, `<a href="/x"><b>${attack}`]) {
          const got = kept(html);
          assertClean(got, html);
          assert.doesNotMatch(got, /<(?!\/?(?:p|a|ul|li|strong|br)\b)|onerror=\w+\([^&]*>|\bno\b/, `${html}\n${got}`);
        }
        assert.match(kept(attack), /ok|^$/, attack);
      }
    });

    it("reads Word", () => {
      assert.equal(
        kept(WORD),
        "<h2>Before you arrive</h2><p><strong>Breakfast</strong> is at <em>eight</em>. " +
          'See <a href="https://example.com/a?b=1&amp;c=2">the menu</a>.</p><p><br></p>' +
          "<ul><li>Towels<ul><li>Large</li></ul></li></ul><ol><li>Ring</li></ol><p>Loft 120</p>",
      );
    });

    it("reads Google Docs", () => {
      assert.equal(
        kept(GOOGLE),
        "<h2>Before you arrive</h2><p><strong>Breakfast</strong> is at <em>eight</em>" +
          '<a href="https://example.com/">here</a></p><p><br></p>' +
          "<ul><li><s>Towels</s><ul><li>Large</li></ul></li></ul>",
      );
    });

    const cases: [string, string, string][] = [
      ["loose text is a paragraph", "Hello", "<p>Hello</p>"],
      ["an empty line parts two", "a<br><br>b<br>c", "<p>a</p><p>b<br>c</p>"],
      ["but not inside a paragraph", "<p>a<br><br>b</p>", "<p>a<br><br>b</p>"],
      [
        "old words for the same",
        "<div><b>a</b><i>b</i><strike>c</strike><del>d</del><tt>e</tt></div>",
        "<p><strong>a</strong><em>b</em><s>cd</s><code>e</code></p>",
      ],
      [
        "the order of marks doesn't matter",
        "<p><em><strong>a</strong></em><strong>b</strong></p>",
        "<p><strong><em>a</em>b</strong></p>",
      ],
      ["headings are two", "<h1>a</h1><h2>b</h2><h3>c</h3><h6>d</h6>", "<h2>a</h2><h2>b</h2><h3>c</h3><h3>d</h3>"],
      ["the source's own lines are spaces", "<p>\n  a\n  <b> b </b>\n c </p>\n\n", "<p>a <strong>b </strong>c</p>"],
      [
        "spaces that were meant are kept",
        "<p>&nbsp;a&nbsp;&nbsp;b &nbsp;c&nbsp;</p>",
        "<p>&nbsp;a&nbsp; b&nbsp; c</p>",
      ],
      ["and one that holds two words together", "<p>10&nbsp;€</p>", "<p>10&nbsp;€</p>"],
      [
        "lists in lists, in or beside the item",
        "<ul><li>a<ol><li>b</li></ol></li><li>c</li><ul><li>d</li></ul></ul>",
        "<ul><li>a<ol><li>b</li></ol></li><li>c<ul><li>d</li></ul></li></ul>",
      ],
      ["an item of two paragraphs is one", "<ul><li><p>a</p><p>b</p></li></ul>", "<ul><li>a<br>b</li></ul>"],
      [
        "code keeps its spaces",
        "<pre><code>if (a &lt; b) {\n  c\n}\n</code></pre>",
        "<pre><code>if (a &lt; b) {\n  c\n}</code></pre>",
      ],
      ["code of one line each", "<pre><div>a</div><div>  b</div></pre>", "<pre><code>a\n  b</code></pre>"],
      ["a quote", "<blockquote>a<p>b</p></blockquote>", "<blockquote><p>a</p><p>b</p></blockquote>"],
      ["Gmail", '<div dir="ltr">a<div><br></div><div>b</div></div>', "<p>a</p><p><br></p><p>b</p>"],
      [
        "a letter laid out by a table",
        "<table><tr><td><h1>a</h1><p>b</p></td><td><p>c</p></td></tr></table>",
        "<h2>a</h2><p>b</p><p>c</p>",
      ],
      [
        "Word on the web",
        '<ul><li aria-level="1"><p>a</p></li></ul><ul><li aria-level="2"><p>b</p></li></ul>',
        "<ul><li>a<ul><li>b</li></ul></li></ul>",
      ],
      ["nothing", " \n<p>&nbsp;</p><p></p>", ""],
      ["letters that look like tags", "<p>1 &lt; 2 &amp;&amp; &lt;b&gt;</p>", "<p>1 &lt; 2 &amp;&amp; &lt;b&gt;</p>"],
      [
        "a quote in an address",
        '<a href="/a&quot; onclick=&quot;x">b</a>',
        '<p><a href="/a&quot;%20onclick=&quot;x">b</a></p>',
      ],
      [
        "a form whose fields hide its properties",
        FORMS.join(""),
        `<p>a</p>${"<p>x</p><p>b</p>".repeat(FORMS.length - 1)}`,
      ],
      [
        "an address within the site with spaces",
        '<a href=" /our rooms/sea\n view.pdf ">b</a>',
        '<p><a href="/our%20rooms/sea%20view.pdf">b</a></p>',
      ],
      ["a space of no width, and nothing else", "<p>\u200b</p>", ""],
    ];
    for (const [name, html, want] of cases) {
      it(name, () => {
        assert.equal(kept(html), want);
        assert.equal(kept(want), want);
      });
    }

    it("what's written is read as it was, whatever it is", () => {
      let state = 5;
      const roll = (sides: number): number => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return Math.floor((state / 2 ** 32) * sides);
      };
      const KINDS: Kind[] = ["p", "h2", "h3", "quote", "code", "ul", "ol"];
      const TEXTS = ["a", " ", "  b", "\n", "<b>", "&amp;", "\u00a0", "x\u00a0y", "🌿", '"', "\t"];
      for (let i = 0; i < 1500; i++) {
        const text = tidy(
          Array.from({ length: 1 + roll(5) }, () =>
            block(
              KINDS[roll(7)],
              Array.from({ length: roll(5) }, () => ({
                text: TEXTS[roll(TEXTS.length)],
                marks: MARKS.filter(() => roll(4) === 0),
                link: roll(4) ? null : ["/a", "https://a.b/?c&d"][roll(2)],
              })),
              roll(3),
            ),
          ),
        );
        const html = write(text);
        assertClean(html, html);
        const back = take(html);
        assert.equal(faultOf(back), null, html);
        assert.equal(write(back), html);
        assert.equal(faultOf(take(htmlOf(treeOf(text, true)))), null);
      }
    });

    it("broken HTML is still a sound text", () => {
      const bits = [
        "<p>",
        "</p>",
        "<ul>",
        "<li>",
        "</ul>",
        "<b",
        ">",
        "<a href='",
        "'",
        '"',
        "x",
        "<!--",
        "-->",
        "&#0;",
        "&",
        "<pre>",
        "</b>",
        "<h1>",
        "<table><tr><td>",
        "<",
      ];
      let state = 9;
      for (let i = 0; i < 800; i++) {
        let html = "";
        for (let n = 0; n < 14; n++) html += bits[(state = (state * 1103515245 + 12345) % 2147483648) % bits.length];
        const got = take(html);
        assert.equal(faultOf(got), null, html);
        assertClean(write(got), html);
        assert.equal(write(take(write(got))), write(got), html);
      }
    });
  });
}

it("the server's reader takes no longer than the text is long, and isn't undone by depth", () => {
  const began = Date.now(); // the other clock stands still in these tests
  for (const bit of ["<a ", "<a '", '<b "', "<!-", "<div>", "&#", "<li><ul>"])
    sieve(readTokens(bit.repeat(60_000)), all);
  assert.ok(Date.now() - began < 20_000, `${Date.now() - began} ms`);
});

it("a change in one paragraph has only that one made and written again", () => {
  const was = read("<p>a</p><ul><li>b</li></ul><p>c</p>", all);
  const now = insertText(was, { from: { block: 2, at: 1 }, to: { block: 2, at: 1 } }, "d").doc;
  const [before, after] = [treeOf(was, true), treeOf(now, true)];
  assert.equal(before[0], after[0]);
  assert.notEqual(before[2], after[2]);
  assert.equal(write(now), "<p>a</p><ul><li>b</li></ul><p>cd</p>");
});

it("only what's allowed gets in, and the rest is plain", () => {
  const few = allowing(["bold", "bullets"]);
  const html = '<h1>a</h1><ul><li><b>b</b> <i>c</i></li></ul><ol><li>d</li></ol><p><a href="/x">e</a></p><pre>f</pre>';
  assert.equal(write(read(html, few)), "<p>a</p><ul><li><strong>b</strong> c</li></ul><p>d</p><p>e</p><p>f</p>");
});

it("addresses", () => {
  for (const good of [
    "https://a.b/c",
    "mailto:a@b.c",
    "tel:+44123",
    "/rooms",
    "#top",
    "?a=b:c",
    "rooms/loft",
    "//a.b",
  ]) {
    assert.equal(safeAddress(good), good);
  }
  assert.equal(readAddress("anwyn.com/a?b"), "https://anwyn.com/a?b");
  assert.equal(readAddress("ana@example.com"), "mailto:ana@example.com");
  assert.equal(readAddress("localhost:3000/x"), "http://localhost:3000/x");
  assert.equal(readAddress("/our rooms/a.pdf"), "/our%20rooms/a.pdf");
  assert.equal(readAddress(" http://a.b "), "http://a.b");
  for (const bad of ["", "two words", "javascript:alert(1)", "javascript:alert(1.22)", "loft", "x:y"])
    assert.equal(readAddress(bad), null, bad);
  assert.equal(soleAddress(" https://a.b/c\n"), "https://a.b/c");
  assert.equal(soleAddress("see https://a.b"), null);
});

it("plain text goes in by lines and comes out with its signs", () => {
  assert.equal(write(readText("a\r\n\r\n<b>\n")), "<p>a</p><p><br></p><p>&lt;b&gt;</p>");
  const html = "<h2>a</h2><ol><li>b<ul><li>c</li></ul></li><li>d</li></ol>";
  assert.equal(plainOf(read(html, all)), "a\n1. b\n  - c\n2. d");
});
