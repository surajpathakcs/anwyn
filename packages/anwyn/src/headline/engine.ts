// Measures the lines and runs the arrival with WAAPI, on transform, opacity and filter only.
import { lineIndex, lineStarts, waits } from "./lines";
import type { HeadlineBy, HeadlineEffect } from "./types";

export interface PlayOptions {
  by: HeadlineBy;
  effect: HeadlineEffect;
  delay: number;
  stagger: number;
  onDone: () => void;
}

const TIMING: Record<HeadlineEffect, { duration: number; easing: string }> = {
  rise: { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  blur: { duration: 700, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
  ink: { duration: 800, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
};

function from(effect: HeadlineEffect, rtl: boolean): Keyframe {
  if (effect === "blur") return { opacity: 0, filter: "blur(12px)", transform: "translateY(0.3em)" };
  if (effect === "ink") return { opacity: 0.2 };
  return { transform: `translateY(calc(110% + 0.5em)) rotate(${rtl ? -3 : 3}deg)` };
}

const to: Record<HeadlineEffect, Keyframe> = {
  rise: { transform: "translateY(0) rotate(0deg)" },
  blur: { opacity: 1, filter: "blur(0px)", transform: "translateY(0)" },
  ink: { opacity: 1 },
};

/** Starts the arrival of the split words in `root`. Returns a function that stops it and leaves nothing behind. */
export function play(root: HTMLElement, { by, effect, delay, stagger, onDone }: PlayOptions): () => void {
  const rtl = getComputedStyle(root).direction === "rtl";
  const started = performance.now();
  let running: Animation[] = [];
  let width = root.offsetWidth;
  let round = 0;

  const cancel = (): void => {
    round += 1;
    for (const animation of running) animation.cancel();
    running = [];
  };
  const run = (elapsed: number): void => {
    cancel();
    const words = [...root.querySelectorAll<HTMLElement>(".anwyn-headline-w")];
    for (const part of root.querySelectorAll<HTMLElement>(".anwyn-headline-i")) part.style.transformOrigin = "";
    const boxes = words.map((word) => word.getBoundingClientRect());
    const lines = lineIndex(boxes);
    const starts = lineStarts(boxes, lines, rtl);
    const parts = words.flatMap((word, w) =>
      [...word.querySelectorAll<HTMLElement>(":scope > .anwyn-headline-i")].map((el) => ({ el, w })),
    );
    const wait = waits(
      parts.map((part) => lines[part.w]),
      by,
      effect,
      delay,
      stagger,
    );
    running = parts.map(({ el, w }, i) => {
      if (effect === "rise") {
        // By line, the whole line turns about its own start corner, as if it were one thing.
        const x = by === "line" ? `${starts[lines[w]] - (rtl ? boxes[w].right : boxes[w].left)}px` : "0px";
        el.style.transformOrigin = rtl ? `calc(100% + ${x}) 100%` : `${x} 100%`;
      }
      el.style.willChange =
        effect === "blur" ? "transform, opacity, filter" : effect === "ink" ? "opacity" : "transform";
      const animation = el.animate([from(effect, rtl), to[effect]], {
        ...TIMING[effect],
        delay: wait[i] * 1000,
        fill: "both",
      });
      if (elapsed > 0) animation.currentTime = elapsed;
      return animation;
    });
    const mine = round;
    Promise.all(running.map((animation) => animation.finished)).then(
      () => {
        if (mine === round) onDone();
      },
      () => undefined, // Cancelled.
    );
  };

  run(0);
  // A new width before it has arrived means new lines: measure again and carry on from the same moment.
  const watch =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          if (root.offsetWidth === width) return;
          width = root.offsetWidth;
          run(performance.now() - started);
        });
  watch?.observe(root);

  return () => {
    watch?.disconnect();
    cancel();
  };
}
