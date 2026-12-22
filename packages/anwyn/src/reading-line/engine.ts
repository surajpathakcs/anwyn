// Follows the scroll and writes the rail, the readout and the bar straight to the DOM.
import { between, headingAt, progressAt, readout } from "./progress";

/** An element that may not be there yet; a React ref fits. */
interface Slot<T> {
  readonly current: T | null;
}

export interface FollowerParts {
  rail: Slot<HTMLElement>;
  scroller: Slot<HTMLElement>;
  map: Slot<HTMLElement>;
  fill: Slot<HTMLElement>;
  head: Slot<HTMLElement>;
  meter: Slot<HTMLElement>;
  pct: Slot<HTMLElement>;
  left: Slot<HTMLElement>;
  bar: Slot<HTMLElement>;
  /** Each heading's mark in the list, in reading order. */
  marks: { readonly current: readonly (HTMLElement | null)[] };
}

export interface FollowerOptions {
  article: HTMLElement;
  /** The headings' elements, in reading order. */
  headings: readonly HTMLElement[];
  offset: number;
  wordsPerMinute: number;
  /** How many steps the meter has. */
  steps: number;
  parts: FollowerParts;
  /** The heading being read changed; -1 before the first. */
  onHeading: (at: number) => void;
}

/** Starts following the scroll. Returns the function that stops it. */
export function createFollower({
  article,
  headings,
  offset,
  wordsPerMinute,
  steps,
  parts,
  onHeading,
}: FollowerOptions) {
  const { rail, scroller, map, fill, head, meter, pct, left, bar, marks } = parts;
  let words = 1;
  let tops: number[] = [];
  let end = 0;
  const measure = () => {
    const y = window.scrollY;
    // innerText skips hidden text; jsdom has none, so it falls back to textContent.
    words = (article.innerText || article.textContent).split(/\s+/).length;
    tops = headings.map((h) => h.getBoundingClientRect().top + y);
    end = article.getBoundingClientRect().bottom + y;
  };

  let current = -1;
  let shown = "";
  let raf = 0;
  let until = 0;

  const frame = () => {
    raf = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    const line = y + offset;
    const n = tops.length;

    const k = headingAt(tops, line, y, max);
    if (k !== current) {
      current = k;
      onHeading(k);
    }

    const p = progressAt(y, end, vh, max);
    bar.current?.style.setProperty("--p", p.toFixed(4));
    meter.current?.style.setProperty("--n", String(Math.round(p * steps)));
    const text = readout(p, words, wordsPerMinute);
    if (text !== shown && pct.current && left.current) {
      shown = text;
      [pct.current.textContent, left.current.textContent] = text.split("|");
    }

    // The pixel on the line: between the marks of the heading being read and the next one, as far
    // along as the reading line is between those two headings in the article.
    const m = map.current;
    if (m?.offsetParent && n) {
      const box = m.getBoundingClientRect();
      const mark = (i: number) => {
        const r = marks.current[i]?.getBoundingClientRect();
        return r ? r.top + r.height / 2 - box.top : 0;
      };
      const [a, b, from, to] =
        k < 0
          ? [offset, tops[0], 0, mark(0)]
          : k < n - 1
            ? [tops[k], tops[k + 1], mark(k), mark(k + 1)]
            : [tops[k], Math.min(end, max + offset), mark(k), box.height];
      const hy = between(line, a, b, from, to);
      if (head.current) head.current.style.transform = `translate3d(0, ${hy.toFixed(2)}px, 0)`;
      if (fill.current) fill.current.style.transform = `scaleY(${box.height ? (hy / box.height).toFixed(4) : 0})`;

      // If the list is taller than the rail, keep the pixel in view.
      const sc = scroller.current;
      if (sc && sc.scrollHeight > sc.clientHeight + 1) {
        const goal = Math.min(sc.scrollHeight - sc.clientHeight, Math.max(0, hy - sc.clientHeight * 0.4));
        sc.scrollTop += (goal - sc.scrollTop) * 0.2;
        if (Math.abs(goal - sc.scrollTop) > 0.5) until = Math.max(until, performance.now() + 100);
      }

      // Step aside once the article has gone by.
      rail.current?.classList.toggle("anwyn-rl-away", end - y < vh * 0.55);
    }

    if (performance.now() < until) raf = requestAnimationFrame(frame);
  };

  // Run for a moment after anything moves, long enough for a section to finish opening.
  const kick = () => {
    until = performance.now() + 900;
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const resized = new ResizeObserver(() => {
    measure();
    kick();
  });
  resized.observe(article);
  measure();
  kick();
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick);
  return () => {
    cancelAnimationFrame(raf);
    resized.disconnect();
    window.removeEventListener("scroll", kick);
    window.removeEventListener("resize", kick);
  };
}
