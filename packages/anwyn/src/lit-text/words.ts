/** Splits text into alternating runs: words and the whitespace between them, nothing lost. */
export function tokens(text: string): string[] {
  return text.split(/(\s+)/).filter((t) => t.length > 0);
}

/** True for a whitespace run. */
export const isSpace = (t: string): boolean => /^\s+$/.test(t);
