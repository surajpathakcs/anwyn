import type { CodeLang, CodeToken } from "./types";
import { css } from "./css";
import { json } from "./json";
import { c, go, java, python, rust, sql, yaml } from "./others";
import { markup } from "./markup";
import { script } from "./script";
import { shell } from "./shell";
import { collect, type Scanner } from "./tokens";

const jsx: Scanner = (text, add) => script(text, add, true);
const ts: Scanner = (text, add) => script(text, add, false);
const text: Scanner = () => {};
// Added and removed lines are coloured by their bed, so only the headers are marked here.
const diff: Scanner = (source, add) => {
  for (const found of source.matchAll(/^(?:@@|diff |index |---|\+\+\+).*/gm)) {
    add(found.index, found.index + found[0].length, "comment");
  }
};

const SCANNERS: Record<CodeLang, Scanner> = {
  tsx: jsx,
  jsx,
  js: jsx,
  ts,
  css,
  html: markup,
  json,
  bash: shell,
  diff,
  python,
  sql,
  yaml,
  go,
  rust,
  java,
  c,
  text,
};

const ENDINGS: readonly (readonly [CodeLang, string])[] = [
  ["tsx", "tsx"],
  ["ts", "ts mts cts"],
  ["jsx", "jsx"],
  ["js", "js mjs cjs"],
  ["css", "css scss"],
  ["html", "html htm svg xml vue"],
  ["json", "json jsonc webmanifest"],
  ["bash", "sh bash zsh"],
  ["diff", "diff patch"],
  ["python", "py pyi"],
  ["sql", "sql"],
  ["yaml", "yaml yml toml"],
  ["go", "go"],
  ["rust", "rs"],
  ["java", "java kt cs"],
  ["c", "c h cc cpp hpp"],
];

/** Whether it's a language this can colour. */
export const isLang = (name: string): name is CodeLang => Object.hasOwn(SCANNERS, name);

/** The language a file's ending points to, or plain text. */
export function langOf(name: string | undefined): CodeLang {
  const dot = name?.lastIndexOf(".") ?? -1;
  if (!name || dot < 0) return "text";
  const ending = name.slice(dot + 1).toLowerCase();
  return ENDINGS.find(([, endings]) => endings.split(" ").includes(ending))?.[0] ?? "text";
}

/** The lines as they're shown: one kind of line ending, no blank lines at either end. */
export function toLines(code: string): string[] {
  const lines = code.split(/\r\n?|\n/);
  const first = lines.findIndex((line) => line.trim() !== "");
  if (first < 0) return [""];
  let end = lines.length;
  while (!lines[end - 1]?.trim()) end--;
  return lines.slice(first, end);
}

/** Each line of `source` as its coloured runs. Joined again, they are `source` exactly. */
export function scan(source: string, lang: CodeLang): CodeToken[][] {
  // A language from plain JavaScript may be one we don't know.
  return collect(source, Object.hasOwn(SCANNERS, lang) ? SCANNERS[lang] : text);
}
