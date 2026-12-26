import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CodeLang, CodeToken } from "./types";
import { langOf, scan, toLines } from "./index";

/** Milliseconds of this process's own work, so a busy machine doesn't count. */
function stopwatch(): () => number {
  const start = process.cpuUsage();
  return () => process.cpuUsage(start).user / 1000;
}

const LANGS: CodeLang[] = [
  "tsx",
  "ts",
  "jsx",
  "js",
  "css",
  "html",
  "json",
  "bash",
  "diff",
  "python",
  "sql",
  "yaml",
  "go",
  "rust",
  "java",
  "c",
  "text",
];

const join = (lines: CodeToken[][]): string => lines.map((line) => line.map((token) => token.text).join("")).join("\n");

/** Tokens as "kind:text", trimmed, plain ones left out. */
const coloured = (source: string, lang: CodeLang): string[] =>
  scan(source, lang)
    .flat()
    .filter((token) => token.kind && token.kind !== "punctuation")
    .map((token) => `${token.kind}:${token.text.trim()}`);

const NASTY = [
  "",
  "\n\n",
  "a\r\nb\rc",
  "`a ${`b ${c} d`} e` + 1",
  "`${`${`",
  "/* never closed\n// x",
  "'open\n\"open\\",
  "const r = /[/\\]]+/g; x = a / b / c; y = /[",
  "<p>it's {a < b ? <>x</> : null}</p>",
  "<a b='1' c={{ d: 2 }} {...e} /></a></b>",
  "<div><div><div>",
  "<!-- <script> --><style>a{}</style><script>let a = '</script>'",
  'cat <<EOF\n$a "b\nEOF\necho ${x',
  'echo "a $b \\" $(c) $',
  "url(a b) url( 'c' ) @media{ #fff !important",
  '{"a": [1e5, true, "\\',
  "👩‍👩‍👧 'é \\👍' مرحبا",
  "\\",
  "<",
  "</",
  "${",
];

describe("the languages from outside the web", () => {
  it("colours Python", () => {
    assert.deepEqual(coloured('def due(n: int) -> str:  # nights\n    return f"{n * 95.5}"', "python"), [
      "keyword:def",
      "function:due",
      "comment:# nights",
      "keyword:return",
      'string:f"{n * 95.5}"',
    ]);
    assert.deepEqual(coloured('"""One\ntwo"""\nx = 1_000', "python"), [
      'string:"""One',
      'string:two"""',
      "number:1_000",
    ]);
  });
  it("colours SQL in either case", () => {
    assert.deepEqual(coloured("SELECT count(*) from stays where room = 'Loft' -- all", "sql"), [
      "keyword:SELECT",
      "function:count",
      "keyword:from",
      "keyword:where",
      "string:'Loft'",
      "comment:-- all",
    ]);
  });
  it("colours YAML's keys, and leaves an address whole", () => {
    assert.deepEqual(coloured("url: https://a.b/c # home\n- on: true", "yaml"), [
      "property:url",
      "comment:# home",
      "property:on",
      "keyword:true",
    ]);
  });
  it("tells a lifetime from a character in Rust", () => {
    assert.deepEqual(coloured("fn a<'x>(c: &'x str) { let q = 'z'; }", "rust"), [
      "keyword:fn",
      "keyword:let",
      "string:'z'",
    ]);
  });
});

describe("round trip", () => {
  const check = (source: string): void => {
    for (const lang of LANGS) {
      const lines = scan(source, lang);
      assert.equal(join(lines), source, `${lang}: ${JSON.stringify(source)}`);
      for (const token of lines.flat()) {
        assert.ok(token.text.length > 0 && !token.text.includes("\n"));
        assert.ok(!/^[\udc00-\udfff]|[\ud800-\udbff]$/.test(token.text), JSON.stringify(source));
      }
    }
  };

  it("keeps every character of nasty samples", () => NASTY.forEach(check));

  it("keeps every character of random strings", () => {
    const bits = [
      ...Array.from("\"'`/\\*<>{}()[]#$@;:=!.-+&| \n\ta1"),
      ...["${", "</", "/*", "*/", "//", "<!--", "-->", "<a", "<script>", "</style>", "<<E"],
      ...["😀", "é", "\r", "url(", "if ", "function ", "@media", "--x", "\nE\n"],
    ];
    let seed = 7;
    const next = (): number => (seed = (seed * 48271) % 2147483647);
    for (let n = 0; n < 500; n++) {
      check(Array.from({ length: next() % 60 }, () => bits[next() % bits.length]).join(""));
    }
  });

  it("stays linear on long awkward input", () => {
    const spent = stopwatch();
    for (const bit of ["=/[", "<a ", "`${", "/*", '"\\', "<<E\n", "<p>{", "url(", "a "]) {
      for (const lang of LANGS) scan(bit.repeat(20_000), lang);
    }
    assert.ok(spent() < 25000);
  });
});

describe("colours", () => {
  it("tsx", () => {
    assert.deepEqual(scan("const a = 1; // b", "tsx"), [
      [
        { text: "const ", kind: "keyword" },
        { text: "a " },
        { text: "= ", kind: "punctuation" },
        { text: "1", kind: "number" },
        { text: "; ", kind: "punctuation" },
        { text: "// b", kind: "comment" },
      ],
    ]);
    assert.deepEqual(coloured('function Hi() { return <b id="x">{go(true)}</b>; }', "tsx"), [
      "keyword:function",
      "function:Hi",
      "keyword:return",
      "tag:b",
      "property:id",
      'string:"x"',
      "function:go",
      "keyword:true",
      "tag:b",
    ]);
  });

  it("jsx text is plain, with apostrophes, nesting and fragments", () => {
    const source = "const a = <>\n  <p>it's <em>so</em> {n} don't</p>\n</>;\nlet b = 'c';";
    assert.deepEqual(coloured(source, "tsx"), [
      "keyword:const",
      "tag:p",
      "tag:em",
      "tag:em",
      "tag:p",
      "keyword:let",
      "string:'c'",
    ]);
  });

  it("generics and comparisons don't open JSX", () => {
    for (const source of [
      "const [a] = useState<string>(null);",
      "const f = <T,>(x: T) => x;",
      "const f = <T extends object>(x: T) => x;",
      "type F = <T>(x: T) => T;",
      "if (a < b && c > d) go();",
    ]) {
      assert.equal(coloured(`${source}\nconst z = 's';`, "tsx").at(-1), "string:'s'", source);
      assert.ok(!coloured(source, "tsx").some((t) => t.startsWith("tag:")), source);
    }
  });

  it("tells a regex from a division", () => {
    assert.deepEqual(coloured("x = a / 2 / b;", "js"), ["number:2"]);
    assert.deepEqual(coloured("x = /a'b/g.test(s)", "js"), ["string:/a'b/g", "function:test"]);
    assert.deepEqual(coloured("return /x/;", "ts"), ["keyword:return", "string:/x/"]);
  });

  it("scans inside templates", () => {
    assert.deepEqual(coloured("`a ${f(`b`)} c`", "ts"), ["string:`a", "function:f", "string:`b`", "string:c`"]);
  });

  it("css", () => {
    const source =
      "@media (min-width: 2px) {\n  a.b:hover { --c: #fff; margin: 1.5rem 0 !important; background: url(x.png) }\n}";
    assert.deepEqual(coloured(source, "css"), [
      "keyword:@media",
      "number:2px",
      "tag:a.b",
      "tag:hover",
      "property:--c",
      "number:#fff",
      "property:margin",
      "number:1.5rem 0",
      "keyword:!important",
      "property:background",
      "function:url",
      "string:x.png",
    ]);
  });

  it("html, with what's inside style and script", () => {
    const source = "<!doctype html><a href=x>it's</a><style>p{color:red}</style><script>let a</script>";
    assert.deepEqual(coloured(source, "html"), [
      "keyword:<!doctype html>",
      "tag:a",
      "property:href",
      "string:x",
      "tag:a",
      "tag:style",
      "tag:p",
      "property:color",
      "tag:style",
      "tag:script",
      "keyword:let",
      "tag:script",
    ]);
  });

  it("json", () => {
    assert.deepEqual(coloured('{ "a": "b", "c": [-1, null] } // d', "json"), [
      'property:"a"',
      'string:"b"',
      'property:"c"',
      "number:-1",
      "keyword:null",
      "comment:// d",
    ]);
  });

  it("shell", () => {
    const source = '# go\nA=1 npm i -D "x $y" && if true; then ls; fi\ncat <<EOF\nit\'s\nEOF\npwd';
    assert.deepEqual(coloured(source, "bash"), [
      "comment:# go",
      "function:npm",
      'string:"x',
      'string:"',
      "keyword:if",
      "function:true",
      "keyword:then",
      "function:ls",
      "keyword:fi",
      "function:cat",
      "string:it's",
      "string:EOF",
      "function:pwd",
    ]);
  });

  it("diff and text", () => {
    assert.deepEqual(scan("@@ -1 @@\n+a", "diff"), [[{ text: "@@ -1 @@", kind: "comment" }], [{ text: "+a" }]]);
    assert.deepEqual(scan("a\n\nb", "text"), [[{ text: "a" }], [], [{ text: "b" }]]);
  });
});

it("langOf goes by the ending", () => {
  assert.equal(langOf("a/b.test.TSX"), "tsx");
  assert.equal(langOf("x.vue"), "html");
  assert.equal(langOf(".zsh"), "bash");
  for (const name of [undefined, "Makefile", "a.constructor", "a."]) {
    assert.equal(langOf(name), "text");
  }
});

it("toLines drops blank edges and unifies line endings", () => {
  assert.deepEqual(toLines("\r\n  \r\n  a\r\rb\n\n"), ["  a", "", "b"]);
  assert.deepEqual(toLines(" \n "), [""]);
});

it("scans 1,000 lines quickly", () => {
  const source = 'export const A = () => <p className="x">{fn(1, `a${b}`)} it\'s</p>; // c\n'.repeat(1000);
  scan(source, "tsx");
  const spent = stopwatch();
  scan(source, "tsx");
  assert.ok(spent() < 250);
});
