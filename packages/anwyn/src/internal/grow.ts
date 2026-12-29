// Grows an opened picture out of its thumbnail and puts it back. No React.
import { cut, onto, type Box } from "./box";
import { prefersReducedMotion } from "./media";

const ID = "anwyn-grow";
/** Gathers speed, so the way is seen, and lands softly. */
const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";

export interface Grow {
  /** Called halfway through the other way, it turns round from there. Resolves true if it got to the end. */
  play: (way: "in" | "out") => Promise<boolean>;
  /** Keeps the thumbnail of the picture being shown out of sight: it's the one that's out. */
  lift: (thumb: HTMLElement | null) => void;
  dispose: () => void;
}

const running = (el: Element): Animation[] =>
  "getAnimations" in el ? el.getAnimations().filter(({ id }) => id === ID) : [];

/** The thumbnail's box, if any of it is in the window. */
function seen(el: HTMLElement): Box | null {
  const box = el.getBoundingClientRect();
  const inView = box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
  return box.width > 0 && inView ? box : null;
}

export interface GrowOptions {
  dialog: HTMLDialogElement;
  /** What grows. */
  picture: () => HTMLElement | null;
  /** Where it comes from. */
  thumb: () => HTMLElement | null;
  /** Undoes whatever a hand did to it, at once, so its place can be measured. Returns what to do after that. */
  settle: () => () => void;
}

export function createGrow({ dialog, picture: find, thumb, settle }: GrowOptions): Grow {
  /** An animation, so the thumbnail's own styles stay its own. */
  let hidden: Animation | undefined;
  let lifted: HTMLElement | null = null;

  const lift = (el: HTMLElement | null): void => {
    if (el === lifted) return;
    hidden?.cancel();
    lifted = el;
    hidden = el && "animate" in el ? el.animate({ opacity: [0, 0] }, { duration: 1, fill: "forwards" }) : undefined;
  };

  return {
    lift,
    async play(way) {
      const picture = find();
      if (!picture || !("getAnimations" in picture)) return true;

      // Where it is now, however it got there: half grown, zoomed or pulled down.
      const moving = running(picture).length > 0;
      const now = picture.getBoundingClientRect();
      const clipNow = moving ? getComputedStyle(picture).clipPath : "inset(0px round 0px)";
      for (const animation of [...running(picture), ...running(dialog)]) animation.cancel();

      if (prefersReducedMotion()) {
        const fade = dialog.animate(
          { opacity: way === "in" ? [0, 1] : [1, 0] },
          { id: ID, duration: 160, fill: way === "out" ? "forwards" : "none" },
        );
        return fade.finished.then(
          () => true,
          () => false,
        );
      }

      // Back to rest, so that home can be measured.
      const resume = settle();
      const home = picture.getBoundingClientRect();

      const el = thumb();
      if (way === "out" && el && "scrollIntoView" in Element.prototype)
        el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      lift(null);
      const box = el && seen(el);
      const far: Keyframe = box
        ? {
            transform: onto(box, home),
            clipPath: cut(box, home, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0),
            opacity: 1,
          }
        : { transform: "scale(0.94)", clipPath: "inset(0px round 0px)", opacity: 0 };
      lift(el);
      const here: Keyframe = { transform: "none", clipPath: "inset(0px round 0px)", opacity: 1 };
      const from: Keyframe =
        way === "out" || moving ? { transform: onto(now, home), clipPath: clipNow, opacity: 1 } : far;

      const animation = picture.animate([from, way === "in" ? here : far], {
        id: ID,
        duration: way === "in" ? 520 : 380,
        easing: EASE,
        fill: way === "out" ? "forwards" : "none",
      });
      resume();
      return animation.finished.then(
        () => true,
        () => false, // cancelled: it was turned round
      );
    },
    dispose() {
      const picture = find();
      for (const animation of [...running(dialog), ...(picture ? running(picture) : [])]) animation.cancel();
      lift(null);
    },
  };
}
