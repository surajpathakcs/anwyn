// Where the sheet goes, and when the bar hides. No DOM.

/** The sheet's left edge: centred under `centre`, but never closer than `pad` to the bar's ends. */
export const sheetLeft = (centre: number, width: number, total: number, pad: number): number =>
  Math.round(Math.max(pad, Math.min(centre - width / 2, total - width - pad)));

/** Where the page was at the last real movement, and whether the bar is away. */
export interface Travel {
  at: number;
  hidden: boolean;
}

/** `top` is how far down the bar is never hidden; `slack` ignores a hand that only trembles. */
export function travel(last: Travel, y: number, top: number, slack = 6): Travel {
  if (y <= top) return { at: y, hidden: false };
  if (Math.abs(y - last.at) < slack) return last;
  return { at: y, hidden: y > last.at };
}
