// Moving through the rows of one menu. Pure.
import { find, isTyping, type, type Typed } from "../internal/typeahead";
import type { MenuAction, MenuItem } from "./types";

export const isAction = (item: MenuItem): item is MenuAction => item.type === undefined;

/** The places of the rows that can be chosen. */
export const usable = (items: readonly MenuItem[]): number[] =>
  items.flatMap((item, i) => (isAction(item) && !item.disabled ? [i] : []));

/** The next usable row, going round. From nowhere, the first or last. */
export function step(items: readonly MenuItem[], at: number | null, by: 1 | -1): number | null {
  const rows = usable(items);
  if (rows.length === 0) return null;
  const here = at === null ? -1 : rows.indexOf(at);
  if (here < 0) return rows[by > 0 ? 0 : rows.length - 1];
  return rows[(here + by + rows.length) % rows.length];
}

/** The row that typing leads to, and what has been typed. A space only counts in the middle of a word. */
export function search(
  items: readonly MenuItem[],
  typed: Typed,
  letter: string,
  now: number,
  at: number | null,
): { typed: Typed; row: number | null } | null {
  if (letter === " " && !isTyping(typed, now)) return null;
  const next = type(typed, letter, now);
  const options = items.map((item, i) => ({
    value: String(i),
    label: isAction(item) ? item.label : "",
    disabled: !isAction(item) || item.disabled,
  }));
  return { typed: next, row: find(options, next.text, at ?? -1) };
}
