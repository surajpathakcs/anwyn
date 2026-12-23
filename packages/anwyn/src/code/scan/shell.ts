import { match, type Add } from "./tokens";

const KEYWORDS = new Set("if then else elif fi for do done while until case esac in function select".split(" "));
// After these, another command may follow.
const LEADING = new Set("if then else elif do while until".split(" "));

const SPACE = /[^\S\n]+/y;
const COMMENT = /#[^\n]*/y;
const HEREDOC = /<<(?!<)-?[^\S\n]*(["']?)(\w+)\1/y;
const SINGLE = /'[^']*'?/y;
const DOUBLE = /[^"\\$]*(?:\\[^][^"\\$]*)*/y;
const VARIABLE = /\$(?:\{[^}\n]*\}?|\w+|[#?@*$!-])/y;
const WORD = /[^\s;|&()<>'"$\\`]+/y;
const ASSIGNMENT = /^[A-Za-z_]\w*\+?=/;

export function shell(text: string, add: Add): void {
  let i = 0;
  // Whether the next word is a command's name.
  let command = true;
  const waiting: string[] = [];

  const paint = (end: number, kind?: Parameters<Add>[2]): void => {
    add(i, end, kind);
    i = end;
  };
  const eat = (pattern: RegExp, kind?: Parameters<Add>[2]): string | undefined => {
    const found = match(pattern, text, i);
    if (found) paint(i + found.length, kind);
    return found;
  };
  // A here-document's lines, up to and with the one that is only its word.
  const body = (word: string): void => {
    let start = i;
    while (start < text.length) {
      const newline = text.indexOf("\n", start);
      const end = newline < 0 ? text.length : newline;
      const last = text.slice(start, end).trim() === word;
      start = end + 1;
      if (last) break;
    }
    paint(Math.min(start, text.length), "string");
  };

  while (i < text.length) {
    if (eat(SPACE)) continue;
    const char = text[i] ?? "";
    if (char === "\n") {
      paint(i + 1);
      command = true;
      waiting.splice(0).forEach(body);
    } else if (char === "#" && (i === 0 || /[\s;|&(]/.test(text[i - 1] ?? ""))) {
      eat(COMMENT, "comment");
    } else if (char === "<" && text[i - 1] !== "<") {
      HEREDOC.lastIndex = i;
      const found = HEREDOC.exec(text);
      if (found) {
        waiting.push(found[2]);
        paint(i + found[0].length, "punctuation");
      } else paint(i + 1, "punctuation");
    } else if (";|&()<>".includes(char)) {
      paint(i + 1, "punctuation");
      if (char !== "<" && char !== ">") command = true;
    } else if (char === "'" || char === '"') {
      // A quoted value leaves `A="b" cmd` still waiting for its command.
      if (text[i - 1] !== "=") command = false;
      if (char === "'") eat(SINGLE, "string");
      else {
        paint(i + 1, "string");
        while (i < text.length) {
          eat(DOUBLE, "string");
          if (eat(VARIABLE)) continue;
          const end = text[i] === '"';
          if (i < text.length) paint(i + 1, "string");
          if (end) break;
        }
      }
    } else if (char === "\\") {
      paint(Math.min(i + 2, text.length));
    } else if (!eat(VARIABLE)) {
      const word = match(WORD, text, i);
      if (!word) paint(i + 1);
      else if (KEYWORDS.has(word) && (command || word === "in")) {
        paint(i + word.length, "keyword");
        command = LEADING.has(word);
      } else if (command && !ASSIGNMENT.test(word) && word !== "{" && word !== "}") {
        paint(i + word.length, word.startsWith("-") ? undefined : "function");
        command = false;
      } else paint(i + word.length);
    }
  }
}
