// What is picked after a click. Pure. Keys stay in the order they were picked.

/** Every key from `from` to `to`, starting at `from`, whichever comes first in `keys`. */
export function rangeOf(keys: readonly string[], from: string, to: string): string[] {
  const a = keys.indexOf(from);
  const b = keys.indexOf(to);
  if (b < 0) return [];
  if (a < 0) return [to];
  return a <= b ? keys.slice(a, b + 1) : keys.slice(b, a + 1).reverse();
}

export function toggle(picked: readonly string[], key: string): string[] {
  return picked.includes(key) ? picked.filter((other) => other !== key) : [...picked, key];
}

/** `picked` with `more` added after it, none twice. */
export const add = (picked: readonly string[], more: readonly string[]): string[] => [...new Set([...picked, ...more])];
