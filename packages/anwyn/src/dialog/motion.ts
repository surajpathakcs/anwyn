// Moves the dialog in and out, and from one size to the next. No React.
import { prefersReducedMotion } from "../internal/media";
import { foldInto, visibleRadius, type Box } from "./fold";
import type { DialogSide } from "./types";

const ID = "anwyn-dialog";
/** Gathers speed, so the way is seen, and lands softly. */
const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";
/** The card's height comes a little after its width, and goes a little before it: it unfolds, and folds. */
const LATER = "cubic-bezier(0.5, 0, 0.14, 1)";
const SOONER = "cubic-bezier(0.32, 0, 0.1, 1)";
const IN = 620;
const OUT = 480;
/** For a change of size while it's open. */
const RESIZE = 440;
/** How long the button and the card take to become one another, so the button's words don't vanish. */
const MELT = 80;

const CUT_X = "--anwyn-dialog-cut-x";
const CUT_Y = "--anwyn-dialog-cut-y";
const ROUND = "--anwyn-dialog-round";

export interface Motion {
  /** Called halfway through the other way, it turns round from there. Resolves true if it got to the end. */
  play: (way: "in" | "out", side: DialogSide) => Promise<boolean>;
  /** Glides to a new size whenever what's in it changes. Returns how to stop. */
  followSize: () => () => void;
  dispose: () => void;
}

/** How the dialog and the panel in it are drawn: the dialog travels, and the panel is cut to size. */
interface Pose {
  dialog: { translate: string; scale: string; opacity: string };
  cutX: string;
  cutY: string;
  round: string;
  paper: string;
  /** How much of the card is seen, where it lies over its button. */
  there: string;
}

export function createMotion(dialog: HTMLDialogElement, opener: HTMLElement | null): Motion {
  const panel = dialog.firstElementChild as HTMLElement;
  /** What is under way. */
  let moves: Animation[] = [];
  /** Keeps the opener out of sight while the dialog is out of it. An animation, so its styles stay its own. */
  let hidden: Animation | undefined;
  let resize: Animation | undefined;

  const pose = (): Pose => {
    const { translate, scale, opacity } = getComputedStyle(dialog);
    const drawn = getComputedStyle(panel);
    return {
      dialog: { translate, scale, opacity },
      cutX: drawn.getPropertyValue(CUT_X),
      cutY: drawn.getPropertyValue(CUT_Y),
      round: drawn.getPropertyValue(ROUND),
      paper: drawn.backgroundColor,
      there: drawn.opacity,
    };
  };

  /** The pose it comes from and goes to. */
  const away = (home: Pose, side: DialogSide): Pose => {
    if (side !== "center") {
      const off = side === "right" ? `${dialog.offsetWidth}px 0px` : `0px ${dialog.offsetHeight}px`;
      return { ...home, dialog: { ...home.dialog, translate: off } };
    }
    const from = opener && onScreen(opener);
    if (!from) return { ...home, dialog: { translate: "0px 1.25rem", scale: "0.97", opacity: "0" } };
    const { translate, cutX, cutY } = foldInto(from, dialog.getBoundingClientRect());
    const { borderTopLeftRadius, backgroundColor } = getComputedStyle(opener);
    const clear = /^(transparent|rgba\(.*, 0\))$/.test(backgroundColor);
    return {
      dialog: { ...home.dialog, translate },
      cutX: `${cutX}px`,
      cutY: `${cutY}px`,
      round: `${visibleRadius(borderTopLeftRadius, from)}px`,
      paper: clear ? home.paper : backgroundColor,
      there: "0",
    };
  };

  /** Without scrollbars while it's on the way to a size it all fits in. */
  const move = (moving: boolean): void => {
    dialog.toggleAttribute("data-moving", moving && panel.scrollHeight <= panel.clientHeight);
  };

  return {
    async play(way, side) {
      const pulled = dialog.getAnimations().filter(({ id }) => id === ID);
      const dragged = dialog.style.translate !== "";
      const now = moves.length > 0 || pulled.length > 0 || dragged ? pose() : null;
      for (const animation of [...moves, ...pulled]) animation.cancel();
      moves = [];
      dialog.style.translate = "";
      hidden?.cancel();
      hidden = undefined;
      if (prefersReducedMotion()) return true;
      // It leaves at the size it has, even if that was still changing.
      if (way === "out") resize?.pause();
      else resize?.play();

      move(true);
      const home = pose();
      const far = away(home, side);
      const [from, to] = way === "in" ? [now ?? far, home] : [now ?? home, far];
      const time = way === "in" ? IN : OUT;
      const timing: KeyframeAnimationOptions = {
        id: ID,
        duration: time,
        easing: EASE,
        fill: way === "out" ? "both" : "none",
      };
      const [across, down] = way === "in" ? [SOONER, LATER] : [LATER, SOONER];
      moves = [dialog.animate([from.dialog, to.dialog], timing)];
      const shape = (easing: string, frames: Keyframe[]): void => {
        moves.push(
          panel.animate(frames, { ...timing, easing }),
          dialog.animate(frames, { ...timing, easing, pseudoElement: "::before" }),
        );
      };
      if (side === "center") {
        shape(across, [
          { [CUT_X]: from.cutX, [ROUND]: from.round },
          { [CUT_X]: to.cutX, [ROUND]: to.round },
        ]);
        shape(down, [{ [CUT_Y]: from.cutY }, { [CUT_Y]: to.cutY }]);
        // What's in it rides with its top edge, rather than waiting behind it.
        for (const part of panel.children)
          moves.push(
            part.animate([{ translate: `0px ${from.cutY}` }, { translate: `0px ${to.cutY}` }], {
              ...timing,
              easing: down,
            }),
          );
        // The button's colour is only seen near the button: it turns to paper early, and back late.
        moves.push(
          panel.animate(
            [{ backgroundColor: from.paper }, { backgroundColor: to.paper }],
            way === "in"
              ? { ...timing, duration: IN * 0.4, easing: "ease-in-out" }
              : { ...timing, delay: OUT * 0.4, duration: OUT * 0.35, easing: "ease-in-out" },
          ),
        );
        const melt = { ...timing, duration: MELT, easing: "linear", delay: way === "in" ? 0 : OUT - MELT };
        moves.push(panel.animate([{ opacity: from.there }, { opacity: to.there }], melt));
        // The button itself is whole until the card covers it, and again before the card lets it be seen.
        hidden = opener?.animate(
          { opacity: [0, 0] },
          way === "in" ? { delay: MELT, duration: 1, fill: "forwards" } : { duration: OUT - MELT },
        );
      }
      const mine = moves;
      return Promise.all(mine.map((animation) => animation.finished)).then(
        () => {
          if (way === "in" && moves === mine) {
            moves = [];
            move(false);
          }
          return true;
        },
        () => false, // cancelled: it was turned round
      );
    },

    followSize() {
      if (typeof ResizeObserver === "undefined") return () => {};
      let width = dialog.offsetWidth;
      let height = dialog.offsetHeight;
      const watch = new ResizeObserver(() => {
        const from = resize ? dialog.offsetHeight : height;
        const turning = moves.length > 0;
        if (turning && resize) return; // on its way out, at the size it has
        resize?.cancel();
        resize = undefined;
        const was = width;
        width = dialog.offsetWidth;
        height = dialog.offsetHeight;
        // A window being resized, or something inside that is gliding by itself, is followed as it goes.
        if (turning || width !== was || Math.abs(height - from) < 1 || prefersReducedMotion() || glides(panel)) return;
        move(true);
        const glide = dialog.animate([{ height: `${from}px` }, { height: `${height}px` }], {
          id: `${ID}-size`,
          duration: RESIZE,
          easing: EASE,
        });
        resize = glide;
        glide.finished.then(
          () => {
            if (resize !== glide) return;
            resize = undefined;
            if (moves.length === 0) move(false);
          },
          () => {}, // another took over
        );
      });
      // Not the panel: that has the size being glided through.
      for (const part of panel.children) watch.observe(part, { box: "border-box" });
      return () => watch.disconnect();
    },

    dispose() {
      for (const animation of [...moves, ...dialog.getAnimations().filter(({ id }) => id === ID)]) animation.cancel();
      moves = [];
      resize?.cancel();
      hidden?.cancel();
    },
  };
}

/** Whether something inside is changing its own height smoothly already. */
const glides = (el: HTMLElement): boolean =>
  el
    .getAnimations({ subtree: true })
    .some(
      ({ effect, playState }) =>
        playState === "running" &&
        effect instanceof KeyframeEffect &&
        effect.getKeyframes().some((frame) => Object.keys(frame).some((name) => /height|gridTemplateRows/i.test(name))),
    );

function onScreen(el: HTMLElement): Box | null {
  const box = el.getBoundingClientRect();
  const inView = box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
  return box.width > 0 && inView ? box : null;
}
