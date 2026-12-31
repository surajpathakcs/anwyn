import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { test } from "node:test";
import ts from "typescript";

// Samples are text, so the compiler never sees them. This reads every tag in them and asks the component whether it
// has such a prop.
const root = join(import.meta.dirname, "../../..");
const src = join(root, "packages/anwyn/src");
const under = (folder: string, which: RegExp): string[] =>
  readdirSync(join(root, folder), { recursive: true, encoding: "utf8" })
    .filter((file) => which.test(file) && !/node_modules|[\\/]dist[\\/]/.test(file))
    .map((file) => join(root, folder, file));

/** The names of the props of every component, by the component's name. */
function readProps(): Map<string, Set<string>> {
  const config = ts.readConfigFile(join(src, "../tsconfig.json"), (file) => ts.sys.readFile(file));
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, join(src, ".."));
  const entries = under("packages/anwyn/src", /^[a-z-]+[\\/]index\.ts$/);
  const program = ts.createProgram(entries, options);
  const checker = program.getTypeChecker();
  const props = new Map<string, Set<string>>();
  for (const entry of entries) {
    const file = program.getSourceFile(entry.replaceAll("\\", "/"));
    const entered = file && checker.getSymbolAtLocation(file);
    for (const one of entered ? checker.getExportsOfModule(entered) : []) {
      const symbol = one.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(one) : one;
      if (!/^[A-Z]/.test(one.name) || !symbol.valueDeclaration) continue;
      for (const { parameters } of checker.getTypeOfSymbol(symbol).getCallSignatures()) {
        if (!parameters[0]) continue;
        const type = checker.getTypeOfSymbol(parameters[0]);
        const names = props.get(one.name) ?? new Set();
        for (const each of type.isUnion() ? type.types : [type])
          for (const prop of checker.getPropertiesOfType(each)) names.add(prop.name);
        props.set(one.name, names);
      }
    }
  }
  return props;
}

function visit(node: ts.Node, see: (node: ts.Node) => void): void {
  see(node);
  ts.forEachChild(node, (child) => visit(child, see));
}
const parse = (code: string): ts.SourceFile =>
  ts.createSourceFile("sample.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

/** The samples in a page's strings, or in a text's code blocks. */
function samplesIn(file: string): string[] {
  const text = readFileSync(file, "utf8");
  if (file.endsWith(".md")) return [...text.matchAll(/```\w*\r?\n([\s\S]*?)```/g)].map((block) => block[1]);
  const found: string[] = [];
  visit(parse(text), (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) found.push(node.text);
    else if (ts.isTemplateExpression(node))
      found.push(node.head.text + node.templateSpans.map((span) => `x${span.literal.text}`).join(""));
  });
  return found.filter((code) => /<[A-Z]/.test(code));
}

test("no sample uses a prop its component doesn't have", () => {
  const props = readProps();
  let tags = 0;
  const wrong: string[] = [];
  const check = (code: string, file: string, own = new Set<string>()): void =>
    visit(parse(code), (node) => {
      if (!ts.isJsxOpeningElement(node) && !ts.isJsxSelfClosingElement(node)) return;
      const name = node.tagName.getText();
      const known = own.has(name) ? undefined : props.get(name);
      if (!known) return;
      tags++;
      for (const prop of node.attributes.properties) {
        const said = ts.isJsxAttribute(prop) ? prop.name.getText() : "key";
        if (!/^(key|ref|data-.*|aria-.*)$/.test(said) && !known.has(said))
          wrong.push(`${relative(root, file)}: <${name} ${said}>`);
      }
    });
  const texts = ["README.md", "packages/anwyn/README.md", "skills/anwyn/SKILL.md"].map((file) => join(root, file));
  const pages = ["app", "content", "components", "sections"].flatMap((folder) =>
    under(`apps/docs/${folder}`, /\.tsx?$/),
  );
  for (const file of [...texts, ...pages.filter((page) => !basename(page).includes(".test."))])
    for (const code of samplesIn(file)) check(code, file);
  // The pages the browser tests open aren't type-checked either: they use the built package.
  for (const file of under("packages/anwyn/test/browser", /\.tsx$/)) {
    const code = readFileSync(file, "utf8");
    check(code, file, new Set([...code.matchAll(/function ([A-Z]\w*)/g)].map((each) => each[1])));
  }
  assert.deepEqual(wrong, []);
  assert.ok(tags > 500, `only ${tags} tags were read`);
});
