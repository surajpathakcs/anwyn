// Which rows are open, and which title a key goes to. Pure.

/** The open rows after `id` is pressed, or after it's found when `found` is true (which never closes it). */
export function toggle(open: readonly string[], id: string, multiple: boolean, found = false): string[] {
  if (open.includes(id)) return found ? [...open] : open.filter((other) => other !== id);
  return multiple ? [...open, id] : [id];
}

/** The index `key` moves to from `at`, round the ends and past disabled rows, or null if it isn't a moving key. */
export function moveTo(key: string, at: number, disabled: readonly boolean[]): number | null {
  const usable = disabled.flatMap((off, i) => (off ? [] : [i]));
  if (!usable.length) return null;
  switch (key) {
    case "ArrowDown":
      return usable.find((i) => i > at) ?? usable[0];
    case "ArrowUp":
      return usable.findLast((i) => i < at) ?? usable[usable.length - 1];
    case "Home":
      return usable[0];
    case "End":
      return usable[usable.length - 1];
    default:
      return null;
  }
}
