import { falls } from "./falls";
import { box, heap, type Body } from "./physics";

/** Steps in a second. */
export const RATE = 120;
/** From here on the words stand beside the heap. On anything narrower they come above it. */
export const WIDE = "(min-width: 80rem)";

export interface Landing {
  els: HTMLElement[];
  /** The floor and both sides, as the room is now. */
  edges: () => Body[];
  /** The pieces above the room, each about to fall. A later try is a little different from the first. */
  dropped: (attempt: number) => Body[];
  /** Tries one more drop unseen. Gives the one to use once it's found. */
  seek: () => number | undefined;
}

export const falling = (bodies: Body[], clock: number): Body[] =>
  bodies.filter((b, i) => b.w > 0 && clock > falls[i].after * RATE);

/** Measures the room and its pieces, and finds a drop that ends well there. */
export function landing(room: HTMLElement, headline: HTMLElement, words: HTMLElement): Landing {
  const els = [...room.querySelectorAll<HTMLElement>("[data-thing]")];
  const isWide = matchMedia(WIDE).matches;
  const under = headline.offsetTop + headline.offsetHeight;
  // Always their real size. What's too tall for the space under the headline stays away.
  const sizes = els.map((el) => {
    el.style.display = "";
    if (isWide && el.offsetHeight > room.clientHeight - under - 16) el.style.display = "none";
    return [el.offsetWidth, el.offsetHeight];
  });
  const isLow = els.some((el) => el.style.display === "none");
  /** Where the words end that stand beside the heap. Nothing falls there. */
  const beside = isWide ? words.offsetLeft + words.offsetWidth + 15 : 0;
  /** What the heap has to stay under. */
  const foot = isWide ? under : words.offsetTop + words.offsetHeight;

  const dropped = (attempt: number) =>
    falls.map((fall, i) => {
      const [at, turn] = (isWide ? isLow && fall.low : fall.slim) || [fall.at, fall.turn];
      const off = (much: number) => Math.sin(attempt * 12.9 + i * 78.2 + much) * much * Math.min(1, attempt);
      const [w, h] = sizes[i];
      const a = turn + off(0.2);
      // Clear of both sides, and out of sight above, however it's turned.
      const half = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2 + 2;
      const tall = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h) / 2 + 2;
      const x = Math.max(beside + half, Math.min(room.clientWidth - half, (at + off(0.05)) * room.clientWidth));
      return box(x, -Math.max(h, tall), w, h, a);
    });

  const edges = () => {
    const [w, h] = [room.clientWidth, room.clientHeight];
    return [
      box(w / 2, h + 200, w * 3, 400, 0, true),
      box(beside - 200, 0, 400, h * 6, 0, true),
      box(w + 200, 0, 400, h * 6, 0, true),
    ];
  };

  /** How badly it ends: what lies over the words or upside down, and too many lying straight. */
  const faults = (attempt: number): number => {
    const bodies = dropped(attempt);
    const step = heap();
    const around = edges();
    for (let clock = 1; clock < 4 * RATE; clock++) step([...around, ...falling(bodies, clock)], 1 / RATE);
    const seen = bodies.filter((b) => b.w > 0);
    const straight = seen.filter((b) => Math.abs(Math.sin(b.a)) < 0.05).length;
    return seen.reduce(
      (sum, b) => {
        const top = b.y - (Math.abs(Math.sin(b.a)) * b.w + Math.abs(Math.cos(b.a)) * b.h) / 2;
        return sum + Math.max(0, foot - top) + (Math.cos(b.a) < 0.4 ? 60 : 0);
      },
      Math.max(0, straight - 4) * 12,
    );
  };

  let next = 0;
  let tries = 0;
  let best = { attempt: 0, faults: Infinity };
  const seek = () => {
    const now = faults(next);
    if (now < best.faults) best = { attempt: next, faults: now };
    next++;
    tries++;
    if (best.faults > 10 && tries < 24) return undefined;
    const { attempt } = best;
    // Asked again, it goes on to find another.
    tries = 0;
    best = { attempt: 0, faults: Infinity };
    return attempt;
  };
  return { els, edges, dropped, seek };
}
