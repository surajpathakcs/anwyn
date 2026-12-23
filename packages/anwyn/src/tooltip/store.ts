// Which one is out. There's one at a time on a page, so this is shared by every instance, and only touched by events.

export type Kind = "tip" | "card";

export interface Out {
  kind: Kind;
  rect: () => DOMRect;
  /** Goes at once, with no leaving. */
  drop: () => void;
}

/** After a pill leaves, the next one still comes at once for this long, in milliseconds. */
const WARM = 300;

let out: Out | null = null;
let last: { at: number; rect: DOMRect } | null = null;

export const isWarm = (now: number): boolean => out?.kind === "tip" || (last !== null && now - last.at < WARM);

/** Takes the page's one place. Returns where a pill was, for the next pill to travel from. */
export function claim(next: Out, now: number): DOMRect | null {
  const before = out;
  let from = isWarm(now) ? (last?.rect ?? null) : null;
  if (before && before !== next) {
    if (before.kind === "tip") from = before.rect();
    before.drop();
  }
  out = next;
  last = null;
  return next.kind === "tip" ? from : null;
}

export function release(me: Out, now: number): void {
  if (out !== me) return;
  out = null;
  last = me.kind === "tip" ? { at: now, rect: me.rect() } : null;
}
