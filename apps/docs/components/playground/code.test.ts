import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { source, toCode, words } from "./code";
import { choice, defaultsOf, picture, range, text, toggle } from "./controls";

const controls = {
  cell: range(6, 3, 24, 1),
  touch: choice(["scroll", "blow"]),
  gather: toggle(true),
  label: text("Go", 20),
};
const spec = { component: "Dust", entry: "dust", controls, fixed: () => ({ src: "/a.jpg" }) };
const start = defaultsOf(controls);
const jsx = (code: string): string => code.slice(code.indexOf("\n\n") + 2);

describe("toCode", () => {
  it("imports the piece and its stylesheet, and leaves defaults out", () => {
    assert.equal(
      toCode(spec, start, {}),
      'import { Dust } from "anwyn/dust";\nimport "anwyn/dust.css";\n\n<Dust src="/a.jpg" />',
    );
  });
  it("shows no stylesheet for an everyday piece, whose styles are in the shared one", () => {
    assert.ok(!toCode({ ...spec, entry: "select" }, start, {}).includes(".css"));
  });
  it("skips the stylesheet for a piece without one", () => {
    assert.ok(!toCode({ ...spec, stylesheet: false }, start, {}).includes(".css"));
  });
  it("writes each kind of changed prop", () => {
    const code = jsx(toCode(spec, { cell: 10, touch: "blow", gather: false, label: "Go" }, {}));
    assert.equal(code, '<Dust src="/a.jpg" cell={10} touch="blow" gather={false} />');
  });
  it("escapes text that can't sit in a plain attribute", () => {
    assert.ok(toCode(spec, { ...start, label: 'a "b"' }, {}).includes(String.raw`label={"a \"b\""}`));
  });
  it("puts one attribute on a line once it's too long", () => {
    const code = jsx(
      toCode(spec, { ...start, label: "a label long enough to break", cell: 10, touch: "blow", gather: false }, {}),
    );
    assert.equal(code.split("\n")[0], "<Dust");
    assert.equal(code.split("\n").at(-1), "/>");
  });
  it("leaves out controls that aren't props, and shows colours as CSS variables", () => {
    const only = { component: "Rose", entry: "rose", controls: { mood: choice(["a", "b"], { prop: false }) } };
    const code = toCode(only, { mood: "b" }, { "--anwyn-x": "#ffffff" });
    assert.ok(!code.includes("mood"));
    assert.ok(code.includes('style={{ "--anwyn-x": "#ffffff" } as React.CSSProperties}'));
  });
  it("writes a list of objects one to a line, with bare keys", () => {
    const code = jsx(
      toCode({ ...spec, fixed: () => ({ photos: [{ src: "/a.jpg", focus: [0, 1] }, { src: "/b.jpg" }] }) }, start, {}),
    );
    assert.equal(code, '<Dust\n  photos={[\n    { src: "/a.jpg", focus: [0, 1] },\n    { src: "/b.jpg" },\n  ]}\n/>');
  });
  it("breaks a long object over lines", () => {
    const vars = {
      "--anwyn-letter-paper": "#ffffff",
      "--anwyn-letter-ink": "#000000",
      "--anwyn-letter-wax": "#8e2b22",
    };
    const code = jsx(toCode(spec, start, vars));
    assert.ok(code.includes('  style={{\n    "--anwyn-letter-paper": "#ffffff",\n'), code);
    assert.ok(code.includes("\n  } as React.CSSProperties}\n/>"), code);
  });
  it("never prints the address of a picture of the visitor's own", () => {
    const photo = { component: "Dust", entry: "dust", controls: { src: picture([{ src: "/a.jpg", alt: "A" }]) } };
    assert.ok(jsx(toCode(photo, { src: "blob:http://x/1" }, {})).includes('src="/your-photo.jpg"'));
    assert.ok(!jsx(toCode(photo, { src: "/a.jpg" }, {})).includes("src="));
  });
  it("prints source as it stands", () => {
    const code = jsx(toCode({ ...spec, fixed: () => ({ onClick: source("() => save()") }) }, start, {}));
    assert.equal(code, "<Dust onClick={() => save()} />");
  });
  it("writes children from the values, quoting words that JSX would misread", () => {
    const code = (label: string): string =>
      jsx(toCode({ ...spec, fixed: undefined, children: (v) => words(v.label) }, { ...start, label }, {}));
    assert.ok(code("Save it").includes("\n  Save it\n"));
    assert.ok(code("a < b").includes('\n  {"a < b"}\n'));
  });
  it("indents children between the tags", () => {
    assert.equal(
      jsx(toCode({ ...spec, fixed: undefined, children: "<p>Hi</p>" }, start, {})),
      "<Dust>\n  <p>Hi</p>\n</Dust>",
    );
  });
});
