import { match, type Add, SPACE, LINE_COMMENT, BLOCK_COMMENT, QUOTED } from "./tokens";

// Where we are: in code, in a template literal, inside a JSX tag, or between two tags.
type Frame = { in: "code"; depth: number } | { in: "template" } | { in: "tag"; closing: boolean } | { in: "children" };

const KEYWORDS = new Set(
  (
    "abstract as asserts async await break case catch class const continue debugger declare " +
    "default delete do else enum export extends finally for from function if implements import " +
    "in infer instanceof interface is keyof let namespace new of private protected public " +
    "readonly return satisfies static switch throw try type typeof var void while with yield " +
    "this super true false null undefined"
  ).split(" "),
);
// Keywords that stand for a value, so a `/` after one divides.
const VALUES = new Set("this super true false null undefined".split(" "));

const TEMPLATE = /[^`\\$]*(?:(?:\\[^]|\$(?!\{))[^`\\$]*)*/y;
const REGEX = /\/(?:[^\\/\n[]|\\.|\[(?:[^\\\]\n]|\\.)*\])+\/[a-z]*/y;
const NAME = /[\p{L}_$][\p{L}\p{N}\p{M}_$]*/uy;
const NUMBER = /(?:0[xXbBoO][\da-fA-F_]+|(?:\d[\d_]*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)n?/y;
const PUNCTUATION = /[{}()[\].,;:?!+\-*/%=&|^~<>@#]/y;

// A `<` that opens an element, and the type parameters that only look like one.
const ELEMENT = /<(?=>|[A-Za-z][\w.:-]*(?:[\s/>{]|$))/y;
const GENERIC = /<(?:[A-Za-z]\w*\s+extends\s|[A-Z]\w*>\()/y;
const TAG_NAME = /[A-Za-z][\w.:-]*/y;
const ATTRIBUTE = /[^\s/>="'{}<]+/y;
const ATTRIBUTE_VALUE = /"[^"]*"?|'[^']*'?/y;
const TYPE_ARGUMENTS = /<[\w\s,.|[\]]*>/y;
const TEXT = /[^<{]+/y;

export function script(text: string, add: Add, jsx: boolean): void {
  const stack: Frame[] = [{ in: "code", depth: 0 }];
  let i = 0;
  // True after something that has a value: then `/` divides and `<` compares.
  let operand = false;
  let naming = false;
  // A line where a regex didn't close isn't tried again, which keeps this linear.
  let noRegex = 0;

  const paint = (length: number, kind?: Parameters<Add>[2]): void => {
    add(i, i + length, kind);
    i += length;
  };
  const eat = (pattern: RegExp, kind?: Parameters<Add>[2]): boolean => {
    const found = match(pattern, text, i);
    if (found) paint(found.length, kind);
    return !!found;
  };
  const open = (): void => {
    paint(1, "punctuation");
    stack.push({ in: "code", depth: 0 });
    operand = false;
  };
  const element = (): void => {
    paint(1, "punctuation");
    if (text[i] === ">") {
      paint(1, "punctuation");
      stack.push({ in: "children" });
    } else {
      eat(TAG_NAME, "tag");
      stack.push({ in: "tag", closing: false });
    }
  };

  while (i < text.length) {
    const frame = stack[stack.length - 1] ?? { in: "code", depth: 0 };
    const char = text[i] ?? "";

    if (frame.in === "template") {
      eat(TEMPLATE, "string");
      if (text[i] === "`") {
        paint(1, "string");
        stack.pop();
        operand = true;
      } else if (text.startsWith("${", i)) {
        paint(2, "punctuation");
        stack.push({ in: "code", depth: 0 });
        operand = false;
      } else paint(text.length - i, "string");
    } else if (frame.in === "children") {
      if (eat(TEXT)) continue;
      if (char === "{") open();
      else if (text.startsWith("</", i)) {
        paint(2, "punctuation");
        eat(TAG_NAME, "tag");
        stack[stack.length - 1] = { in: "tag", closing: true };
      } else if (match(ELEMENT, text, i) !== undefined) element();
      else paint(1);
    } else if (frame.in === "tag") {
      if (eat(SPACE) || eat(LINE_COMMENT, "comment") || eat(BLOCK_COMMENT, "comment")) continue;
      if (text.startsWith("/>", i)) {
        paint(2, "punctuation");
        stack.pop();
        operand = true;
      } else if (char === ">") {
        paint(1, "punctuation");
        if (frame.closing) stack.pop();
        else stack[stack.length - 1] = { in: "children" };
        operand = true;
      } else if (char === "{") open();
      else if (char === "=" || char === "/") paint(1, "punctuation");
      else if (!eat(ATTRIBUTE_VALUE, "string") && !eat(ATTRIBUTE, "property")) {
        // Not a tag after all: leave it to whatever is around.
        if (!eat(TYPE_ARGUMENTS)) stack.pop();
      }
    } else {
      if (eat(SPACE) || eat(LINE_COMMENT, "comment") || eat(BLOCK_COMMENT, "comment")) continue;
      const name = match(NAME, text, i);
      if (name) {
        const member = text[i - 1] === "." && text[i - 2] !== ".";
        const keyword = !member && KEYWORDS.has(name);
        const called = naming || text[i + name.length] === "(";
        paint(name.length, keyword ? "keyword" : called ? "function" : undefined);
        naming = keyword && name === "function";
        operand = !keyword || VALUES.has(name);
        continue;
      }
      if (char !== "*") naming = false;
      if (eat(NUMBER, "number") || eat(QUOTED, "string")) operand = true;
      else if (char === "`") {
        paint(1, "string");
        stack.push({ in: "template" });
      } else if (char === "/" && !operand && i >= noRegex) {
        if (eat(REGEX, "string")) operand = true;
        else {
          const end = text.indexOf("\n", i);
          noRegex = end < 0 ? text.length : end;
        }
      } else if (jsx && !operand && match(ELEMENT, text, i) !== undefined && match(GENERIC, text, i) === undefined) {
        element();
      } else if (char === "{") {
        frame.depth++;
        paint(1, "punctuation");
        operand = false;
      } else if (char === "}") {
        paint(1, "punctuation");
        if (frame.depth > 0) frame.depth--;
        else if (stack.length > 1) stack.pop();
        operand = false;
      } else if (text.startsWith("++", i) || text.startsWith("--", i)) {
        paint(2, "punctuation");
      } else if (eat(PUNCTUATION, "punctuation")) {
        // A `!` after a value is TypeScript's, and the value is still there.
        operand = char === ")" || char === "]" || (char === "!" && operand);
      } else paint(1);
    }
  }
}
