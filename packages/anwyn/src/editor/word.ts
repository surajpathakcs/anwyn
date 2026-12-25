// What Word, Google Docs and browsers write in a style or a class where HTML has a word for it. Pure.
import type { Kind, Mark } from "./model";
import type { Raw } from "./tokens";

export const isGone = (style: string): boolean =>
  /(?:^|;)\s*(?:display\s*:\s*none|mso-hide\s*:\s*all|mso-list\s*:\s*ignore)/i.test(style);
export const keepsSpaces = (style: string): boolean => /(?:^|;)\s*white-space\s*:\s*(?:pre|break-spaces)/i.test(style);

/** The marks a style puts on or takes off. */
export function marksOfStyle(style: string): Partial<Record<Mark, boolean>> {
  const read = (name: string): string =>
    new RegExp(String.raw`(?:^|;)\s*${name}\s*:\s*([^;]+)`, "i").exec(style)?.[1].trim().toLowerCase() ?? "";
  const out: Partial<Record<Mark, boolean>> = {};
  const [weight, slant] = [read("font-weight"), read("font-style")];
  if (weight) out.bold = weight.startsWith("bold") || Number(weight) >= 600;
  if (slant) out.italic = /^(?:italic|oblique)/.test(slant);
  const line = `${read("text-decoration")} ${read("text-decoration-line")}`;
  if (line.includes("underline")) out.underline = true;
  if (line.includes("line-through")) out.strike = true;
  return out;
}

const textIn = (raw: Raw): string => {
  let text = "";
  for (const kid of raw.kids) text += typeof kid === "string" ? kid : textIn(kid);
  return text;
};

/** What Word draws before an item: "·", "o", "1.", "a)". */
function signOf(raw: Raw): string | null {
  for (const kid of raw.kids) {
    if (typeof kid === "string") continue;
    const found = /mso-list\s*:\s*ignore/i.test(kid.attr("style") ?? "") ? textIn(kid) : signOf(kid);
    if (found !== null) return found;
  }
  return null;
}

/** Word's paragraphs are all <p>: what they are is in their style. */
export function formOfWord(raw: Raw): { kind: Kind; depth: number } | null {
  const [, level] = /mso-list\s*:[^;]*\blevel(\d)/i.exec(raw.attr("style") ?? "") ?? [];
  if (level) {
    const isCounted = /^\s*\(?(?:\d+(?:\.\d+)*|[a-z]{1,2}|[ivxlc]+)[.)]/i.test(signOf(raw) ?? "");
    return { kind: isCounted ? "ol" : "ul", depth: Number(level) - 1 };
  }
  const name = raw.attr("class") ?? "";
  if (/\bMsoTitle\b/.test(name)) return { kind: "h2", depth: 0 };
  return /\bMso(?:Intense)?Quote\b/.test(name) ? { kind: "quote", depth: 0 } : null;
}

/** Is this a row of a real table, rather than one that only holds a page or a letter in place? */
export function isRow(raw: Raw): boolean {
  let cells = 0;
  const isPlain = (kids: Raw["kids"]): boolean => {
    for (const kid of kids) {
      if (typeof kid === "string") continue;
      if (/^(?:table|ul|ol|pre|blockquote|h\d)$/.test(kid.tag) || !isPlain(kid.kids)) return false;
    }
    return true;
  };
  for (const kid of raw.kids) if (typeof kid !== "string" && /^t[dh]$/.test(kid.tag)) cells++;
  return cells > 1 && isPlain(raw.kids);
}
