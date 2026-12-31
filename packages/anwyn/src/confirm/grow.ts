// Grows the question out of what was pressed, folds it back into it, and glides when a message changes its size.
// No React.
import { prefersReducedMotion } from "../internal/media";

/** Gathers speed, so the way is seen, and lands softly. */
const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";
const IN = 560;
const OUT = 420;
/** For a message that comes or goes while it's open. */
const RESIZE = 360;
/** How long the button and the card take to become one another. */
const MELT = 80;

export interface Grow {
  /** Resolves when it has arrived, or left. Never later than it should have. */
  play: (way: "in" | "out") => Promise<void>;
  dispose: () => void;
}

export function createGrow(dialog: HTMLElement, opener: Element | null): Grow {
  const form = dialog.firstElementChild as HTMLElement;
  const actions = form.lastElementChild as HTMLElement;
  /** What is under way. */
  let moves: Animation[] = [];
  /** Keeps the opener out of sight while the question is out of it. */
  let hidden: Animation | undefined;

  const start = (way: "in" | "out"): void => {
    const isIn = way === "in";
    const all: KeyframeAnimationOptions = { duration: isIn ? IN : OUT, fill: "both" };
    /** From one to the other between two moments, each a share of the way. All take as long, so all can turn round. */
    const between = (away: Keyframe, home: Keyframe, from = 0, to = 1, easing = EASE): Keyframe[] => {
      const [first, last] = isIn ? [away, home] : [home, away];
      const held = { ...first, offset: from, easing };
      return [{ ...first, offset: 0 }, held, { ...last, offset: to }, { ...last, offset: 1 }];
    };
    const box = opener && onScreen(opener);
    // What doesn't fit in the window is scrolled, and can't be cut to size.
    if (!box || dialog.scrollHeight > dialog.clientHeight) {
      const low = { translate: "0px 1.25rem", scale: "0.97", opacity: "0" };
      moves = [dialog.animate(between(low, { translate: "0px 0px", scale: "1", opacity: "1" }), all)];
      return;
    }

    const home = dialog.getBoundingClientRect();
    const button = getComputedStyle(opener);
    const { opacity } = button;
    const tint = /^(transparent|rgba\(.*, 0\))$/.test(button.backgroundColor) ? null : button.backgroundColor;
    const look = getComputedStyle(dialog);
    const { backgroundColor, boxShadow, borderTopLeftRadius: round, paddingLeft, paddingRight, paddingTop } = look;
    const { paddingBottom } = look;
    const x = box.left + box.width / 2 - home.left - home.width / 2;
    const y = box.top + box.height / 2 - home.top - home.height / 2;
    const cutX = Math.max(0, (home.width - box.width) / 2);
    const cutY = Math.max(0, (home.height - box.height) / 2);
    // A pill is often given a radius of thousands of pixels.
    const corner = `${Math.min(parseFloat(button.borderTopLeftRadius) || 0, box.width / 2, box.height / 2)}px`;
    /** The card's edge, from the words inside its padding. */
    const inset = (down: number, across: number, radius: string): string =>
      `inset(calc(${down}px - ${paddingTop}) calc(${across}px - ${paddingRight}) calc(${down}px - ${paddingBottom}) calc(${across}px - ${paddingLeft}) round ${radius})`;

    // The paper is drawn by itself for now, or cutting the card would cut its shadow away.
    dialog.toggleAttribute("data-moving", true);
    const paper = { ...all, pseudoElement: "::before" };
    const melt = isIn ? MELT / IN : 1 - MELT / OUT;
    moves = [
      dialog.animate(between({ translate: `${x}px ${y}px` }, { translate: "0px 0px" }), all),
      dialog.animate(
        between(
          { inset: `${cutY}px ${cutX}px`, borderRadius: corner, boxShadow: "none" },
          { inset: "0px 0px", borderRadius: round, boxShadow },
        ),
        paper,
      ),
      dialog.animate(
        isIn ? between({ opacity: 0 }, { opacity: 1 }, 0, melt) : between({ opacity: 0 }, { opacity: 1 }, melt),
        paper,
      ),
      // The button's colour is only seen near the button.
      dialog.animate(
        between(
          { backgroundColor: tint ?? backgroundColor },
          { backgroundColor },
          isIn ? 0 : 0.4,
          isIn ? 0.4 : 0.75,
          "ease-in-out",
        ),
        paper,
      ),
      // The words ride with the top edge. They come once there's room for them, and are gone before it folds.
      form.animate(
        between(
          { clipPath: inset(cutY, cutX, corner), translate: `0px ${cutY}px` },
          { clipPath: inset(0, 0, round), translate: "0px 0px" },
        ),
        all,
      ),
      form.animate(between({ opacity: 0 }, { opacity: 1 }, isIn ? 0.35 : 0, isIn ? 0.9 : 0.4, "ease"), all),
    ];
    // The button is whole until the card covers it, and again before the card lets it be seen.
    hidden = opener.animate(between({ opacity }, { opacity: 0 }, melt, melt), { ...all, fill: isIn ? "both" : "none" });
  };

  const arrived = (): void => {
    for (const move of moves) move.cancel();
    moves = [];
    dialog.removeAttribute("data-moving");
  };

  let glides: Animation[] = [];
  let width = 0;
  let height = 0;
  const watch =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          const from = glides.length > 0 ? dialog.offsetHeight : height;
          const was = width;
          for (const glide of glides) glide.cancel();
          glides = [];
          width = dialog.offsetWidth;
          height = dialog.offsetHeight;
          const by = from - height;
          // The first time, on the way in or out, or when it's the window that changed.
          if (width !== was || moves.length > 0 || Math.abs(by) < 1 || prefersReducedMotion()) return;
          if (dialog.scrollHeight > dialog.clientHeight) return;
          dialog.toggleAttribute("data-gliding", true);
          const timing = { duration: RESIZE, easing: EASE };
          const mine = [
            dialog.animate({ height: [`${from}px`, `${height}px`] }, timing),
            // The buttons ride with the edge beneath them.
            actions.animate({ translate: [`0px ${by}px`, "0px 0px"] }, timing),
          ];
          glides = mine;
          mine[0].finished.then(
            () => {
              if (glides !== mine) return;
              glides = [];
              dialog.removeAttribute("data-gliding");
            },
            () => undefined, // another took over
          );
        });
  watch?.observe(form);

  return {
    play(way) {
      if (!("animate" in dialog) || prefersReducedMotion()) return Promise.resolve();
      for (const glide of glides) glide.finish();
      const isTurning = moves.length > 0;
      dialog.toggleAttribute("data-leaving", way === "out");
      if (isTurning) {
        // Called halfway: back the way it came.
        for (const move of hidden ? [...moves, hidden] : moves) move.updatePlaybackRate(-IN / OUT);
      } else {
        hidden?.cancel();
        hidden = undefined;
        start(way);
      }
      const all = Promise.all(moves.map((move) => move.finished)).then(
        () => {
          if (way === "in" && !dialog.hasAttribute("data-leaving")) arrived();
        },
        () => undefined,
      );
      // A tab out of sight doesn't finish its animations.
      return Promise.race([all, new Promise<void>((done) => setTimeout(done, (way === "in" ? IN : OUT) + 100))]);
    },
    dispose() {
      watch?.disconnect();
      arrived();
      hidden?.cancel();
      for (const glide of glides) glide.cancel();
      for (const name of ["data-leaving", "data-gliding"]) dialog.removeAttribute(name);
    },
  };
}

function onScreen(el: Element): DOMRect | null {
  const box = el.getBoundingClientRect();
  const inView = box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
  return box.width > 0 && inView ? box : null;
}
