// What changed between two rows of filters, and which is which when the app gives them new ids. Pure.
import type { Filter } from "./types";
import { contentOf } from "./verbs";

/** Those of `a` that aren't in `b`, by what they say. */
function without(a: readonly Filter[], b: readonly Filter[]): Filter[] {
  const left = b.map((one) => contentOf([one]));
  return a.filter((one) => {
    const at = left.indexOf(contentOf([one]));
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

/** Those that have gone, and those that are new or say something else. */
export function changes(before: readonly Filter[], now: readonly Filter[]): { gone: Filter[]; news: Filter[] } {
  const news = without(now, before);
  const gone = without(before, now);
  // As many as before, or more: whatever isn't there any more was only changed.
  if (gone.length <= news.length) return { gone: [], news };
  return { gone: gone.filter((one) => !news.some(({ id }) => id === one.id)), news };
}

/** The one with this id among `shown`, as it is in `all`, where the ids may be older. */
export function trace(id: string, shown: readonly Filter[], all: readonly Filter[]): Filter | undefined {
  const seen = shown.find((one) => one.id === id);
  const isSame = (one: Filter): boolean => seen !== undefined && contentOf([one]) === contentOf([seen]);
  return all.find((one) => one.id === id && isSame(one)) ?? all.find(isSame) ?? all.find((one) => one.id === id);
}
