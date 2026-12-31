// Cuts a text into its paragraphs, lists, tables and so on: CommonMark, with GitHub's tables and lists of things to do.
// HTML isn't read as HTML: it is shown as it was written.
import { nameOf, type Target } from "./inline";

export type Align = "left" | "center" | "right" | undefined;

export interface Entry {
  /** Set when it's something to do, or done. */
  task?: boolean;
  blocks: Block[];
}
export type Block = { /** Its own lines, to tell whether it changed. */ source: string } & (
  | { t: "p"; text: string }
  | { t: "h"; level: number; text: string }
  | { t: "code"; lang: string; code: string; done: boolean }
  | { t: "quote"; blocks: Block[] }
  | { t: "list"; start: number | null; loose: boolean; items: Entry[] }
  | { t: "table"; align: Align[]; head: string[]; rows: string[][] }
  | { t: "hr" }
);
export interface Document {
  blocks: Block[];
  targets: Map<string, Target>;
}

const FENCE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^`]*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}>( ?)/;
const ITEM = /^( *)([-*+]|(\d{1,9})([.)]))(?:( +)(.*)|[ \t]*)$/;
const TASK = /^\[([ xX])\][ \t]+/;
const DEFINITION = /^ {0,3}\[([^[\]]+)\]:\s*(?:<([^<>\n]*)>|(\S+))(?:\s+(?:"([^"]*)"|'([^']*)'|\(([^()]*)\)))?\s*$/;
const DASHES = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
/** How deep a list or quote may go: past it, a line is only a line. */
const DEEPEST = 24;

/** What a pattern finds, where any part may be missing. */
const parts = (pattern: RegExp, line: string): (string | undefined)[] | null => pattern.exec(line);
const isBlank = (line: string | undefined): boolean => line === undefined || line.trim() === "";
const indentOf = (line: string): number => line.length - line.trimStart().length;

/** A row's cells. A bar after a backslash, or inside `code`, isn't an edge. */
export function cellsOf(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  const row = line.trim().replace(/^\|/, "");
  for (let i = 0; i < row.length; i++) {
    if (row[i] === "\\" && row[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (row[i] === "|") {
      cells.push(cell.trim());
      cell = "";
    } else cell += row[i];
  }
  if (cell.trim() !== "" || !row.endsWith("|")) cells.push(cell.trim());
  return cells;
}

/** Whether a line starts something of its own, in the middle of a paragraph. */
function interrupts(line: string): boolean {
  if (FENCE.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line)) return true;
  const item = parts(ITEM, line);
  // Only a list from 1, and with words in it: a line may well begin "1984. " or "-".
  return !!item && (item[1] ?? "").length < 4 && !!item[6] && (item[3] === undefined || item[3] === "1");
}

function cut(lines: readonly string[], targets: Map<string, Target>, depth: number): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  const add = (from: number, block: Record<string, unknown>): void => {
    blocks.push({ ...block, source: lines.slice(from, i).join("\n") } as Block);
  };

  while (i < lines.length) {
    const line = lines[i];
    const from = i;
    if (isBlank(line)) {
      i++;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const [, indent, marks, info] = fence;
      const end = new RegExp(`^ {0,3}${marks[0]}{${marks.length},}[ \\t]*$`);
      const code: string[] = [];
      for (i++; i < lines.length && !end.test(lines[i]); i++)
        code.push(lines[i].slice(Math.min(indent.length, indentOf(lines[i]))));
      const done = i < lines.length;
      if (done) i++;
      add(from, { t: "code", lang: /^[^\s{]*/.exec(info.trim())?.[0] ?? "", code: code.join("\n"), done });
      continue;
    }

    if (indentOf(line) >= 4) {
      const code: string[] = [];
      for (; i < lines.length && (isBlank(lines[i]) || indentOf(lines[i]) >= 4); i++) code.push(lines[i].slice(4));
      while (isBlank(code.at(-1))) {
        code.pop();
        i--;
      }
      add(from, { t: "code", lang: "", code: code.join("\n"), done: true });
      continue;
    }

    const heading = parts(HEADING, line);
    if (heading) {
      i++;
      add(from, { t: "h", level: (heading[1] ?? "").length, text: heading[2] ?? "" });
      continue;
    }
    if (RULE.test(line)) {
      i++;
      add(from, { t: "hr" });
      continue;
    }

    if (QUOTE.test(line) && depth < DEEPEST) {
      const inside: string[] = [];
      for (; i < lines.length && !isBlank(lines[i]); i++) {
        if (QUOTE.test(lines[i])) inside.push(lines[i].replace(QUOTE, ""));
        else if (!isBlank(inside.at(-1)) && !interrupts(lines[i])) inside.push(lines[i]);
        else break;
      }
      add(from, { t: "quote", blocks: cut(inside, targets, depth + 1) });
      continue;
    }

    const first = parts(ITEM, line);
    if (first && depth < DEEPEST) {
      const kind = first[4] ?? first[2];
      const items: Entry[] = [];
      let loose = false;
      let gap = false;
      while (i < lines.length) {
        const item = parts(ITEM, lines[i]);
        if (!item || (item[4] ?? item[2]) !== kind || RULE.test(lines[i])) break;
        if (gap && items.length > 0) loose = true;
        gap = false;
        const base = (item[1] ?? "").length;
        const space = item[5]?.length ?? 1;
        const wide = base + (item[2] ?? "").length + (space > 4 ? 1 : space);
        const inside = [lines[i].slice(wide)];
        let open = !isBlank(inside[0]);
        for (i++; i < lines.length; i++) {
          const next = lines[i];
          if (isBlank(next)) {
            // An item that starts empty ends at once.
            if (!open && inside.length === 1) break;
            gap = true;
            inside.push("");
            continue;
          }
          const indent = indentOf(next);
          // Two spaces are enough to belong, also under "1.": that's how most people, and most models, write it.
          if (indent >= Math.min(wide, base + 2)) inside.push(next.slice(Math.min(wide, indent)));
          else if (!gap && open && !interrupts(next) && !ITEM.test(next)) inside.push(next.trimStart());
          else break;
          // A gap between two paragraphs of one item makes the list an airy one. One before a list inside it doesn't.
          if (gap && !ITEM.test(inside.at(-1) ?? "")) loose = true;
          gap = false;
          open = true;
        }
        const task = TASK.exec(inside[0]);
        if (task) inside[0] = inside[0].slice(task[0].length);
        items.push({ ...(task && { task: task[1] !== " " }), blocks: cut(inside, targets, depth + 1) });
        if (i < lines.length && isBlank(lines[i])) {
          gap = true;
          while (i < lines.length && isBlank(lines[i])) i++;
        }
      }
      add(from, { t: "list", start: first[3] === undefined ? null : Number(first[3]), loose, items });
      continue;
    }

    const dashes = lines.at(i + 1);
    if (line.includes("|") && dashes !== undefined && DASHES.test(dashes)) {
      const head = cellsOf(line);
      const under = cellsOf(dashes);
      if (head.length === under.length) {
        const align = under.map((cell): Align => {
          const [left, right] = [cell.startsWith(":"), cell.endsWith(":")];
          return left && right ? "center" : right ? "right" : left ? "left" : undefined;
        });
        const rows: string[][] = [];
        for (i += 2; i < lines.length && !isBlank(lines[i]) && !interrupts(lines[i]); i++) {
          const cells = cellsOf(lines[i]);
          rows.push(head.map((_, n) => cells[n] ?? ""));
        }
        add(from, { t: "table", align, head, rows });
        continue;
      }
    }

    const definition = parts(DEFINITION, line);
    if (definition) {
      const [, name = "", angled, bare = "", ...titles] = definition;
      const title = titles.find((each) => each !== undefined);
      if (!targets.has(nameOf(name))) targets.set(nameOf(name), { href: angled ?? bare, title });
      i++;
      continue;
    }

    const text = [line.trimStart()];
    let level = 0;
    for (i++; i < lines.length && !isBlank(lines[i]); i++) {
      const under = /^ {0,3}(=+|-{2,})[ \t]*$/.exec(lines[i]);
      if (under) {
        level = under[1].startsWith("=") ? 1 : 2;
        i++;
        break;
      }
      if (interrupts(lines[i]) || (lines[i].includes("|") && DASHES.test(lines[i + 1] ?? ""))) break;
      text.push(lines[i].trimStart());
    }
    const whole = text.join("\n").trimEnd();
    add(from, level ? { t: "h", level, text: whole } : { t: "p", text: whole });
  }
  return blocks;
}

/** What may turn into something else with the next few letters: "-" into a list, "|" into a table, "``" into code. */
const UNSURE =
  /^\s*(?:[-*+]|\d{1,9}[.)]?|#{1,6}|`{1,2}|~{1,2}|[-*_=]{1,3}|>|\[[ xX]?\]?|[-*+] \[[ xX]?\]?|\||:?-+:?)\s*$/;

/** The text without the end that can't be told yet. */
export function hold(text: string): string {
  const at = text.lastIndexOf("\n") + 1;
  const last = text.slice(at);
  if (UNSURE.test(last)) return text.slice(0, at);
  // A table is one from its second line, and that line has to be whole.
  if (/^\s*\|/.test(last) || /^[\s|:-]+$/.test(last)) {
    const above = text.slice(0, at).trimEnd().split("\n");
    const before = text.slice(0, at).endsWith("\n\n") || at === 0 ? "" : (above.at(-1) ?? "");
    if (/^\s*\|/.test(last) && !/^\s*\|/.test(before)) return text.slice(0, at);
    if (/^[\s|:-]+$/.test(last) && /^\s*\|/.test(before)) {
      const start = text.lastIndexOf("\n", at - 2) + 1;
      if (cellsOf(last).length < cellsOf(before).length || !DASHES.test(last)) return text.slice(0, start);
    }
  }
  return text;
}

/** Reads a text. `live`: more of it is coming. */
export function readBlocks(text: string, live = false): Document {
  const targets = new Map<string, Target>();
  const whole = text.replace(/\r\n?/g, "\n").replaceAll("\0", "\ufffd");
  const lines = (live ? hold(whole) : whole)
    .split("\n")
    .map((line) => (line.includes("\t") ? line.replace(/^[ \t]+/, (space) => space.replaceAll("\t", "    ")) : line));
  return { blocks: cut(lines, targets, 0), targets };
}
