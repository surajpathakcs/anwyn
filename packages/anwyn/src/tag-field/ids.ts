// Gives each tag an id it keeps while others come and go, so that its element stays the same one. Two tags can read
// alike, so the words won't do. Pure.

export interface Named {
  tags: readonly string[];
  ids: readonly number[];
  /** The next free one. */
  next: number;
}

export const sameTags = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((tag, i) => tag === b[i]);

export const nameAll = (tags: readonly string[]): Named => ({ tags, ids: tags.map((_, i) => i), next: tags.length });

/** The ids for the new tags. What's before and after the change is the same, and so is what only moved. */
export function rename(was: Named, tags: readonly string[]): Named {
  const most = Math.min(was.tags.length, tags.length);
  let head = 0;
  while (head < most && was.tags[head] === tags[head]) head++;
  let tail = 0;
  while (tail < most - head && was.tags.at(-1 - tail) === tags.at(-1 - tail)) tail++;

  const spare = was.tags.map((tag, i) => ({ tag, id: was.ids[i] })).slice(head, was.tags.length - tail);
  let { next } = was;
  const ids = tags.map((tag, i) => {
    if (i < head) return was.ids[i];
    if (i >= tags.length - tail) return was.ids[i - tags.length + was.tags.length];
    const at = spare.findIndex((one) => one.tag === tag);
    return at < 0 ? next++ : spare.splice(at, 1)[0].id;
  });
  return { tags, ids, next };
}
