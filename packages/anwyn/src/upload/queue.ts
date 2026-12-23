export const AT_ONCE = 3;

interface Queued {
  id: string;
  status: string;
}

/** The ids to start now: the ones waiting longest, as far as there are free places. */
export function nextUp(items: readonly Queued[], atOnce = AT_ONCE): string[] {
  const going = items.filter((item) => item.status === "uploading").length;
  return items
    .filter((item) => item.status === "waiting")
    .slice(0, Math.max(0, atOnce - going))
    .map((item) => item.id);
}
