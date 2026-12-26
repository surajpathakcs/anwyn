// Moves the dialog in and out. No React.
import { prefersReducedMotion } from "../internal/media";
import { foldInto, visibleRadius, type Box } from "./fold";
import type { DialogSide } from "./types";

const ID = "anwyn-dialog";
/** Gathers speed, so the way is seen, and lands softly. */
const EASE = "cubic-bezier(0.45, 0.05, 0.1, 1)";
const IN = 640;
const OUT = 460;

export interface Motion {
  /** Called halfway through the other way, it turns round from there. Resolves true if it got to the end. */
  play: (way: "in" | "out", side: DialogSide) => Promise<boolean>;
  dispose: () => void;
}

/** How the dialog and the panel in it are drawn: the dialog travels, and the panel is cut to size. */
interface Pose {
  dialog: { translate: string; scale: string; opacity: string };
  panel: { clipPath: string; backgroundColor: string };
}

export function createMotion(dialog: HTMLDialogElement, opener: HTMLElement | null): Motion {
  const panel = dialog.firstElementChild as HTMLElement;
  /** Keeps the opener out of sight while the dialog is out of it. An animation, so its styles stay its own. */
  let hidden: Animation | undefined;

  const pose = (): Pose => {
    const { translate, scale, opacity } = getComputedStyle(dialog);
    const { clipPath, backgroundColor, borderRadius } = getComputedStyle(panel);
    return {
      dialog: { translate, scale, opacity },
      panel: { clipPath: clipPath === "none" ? `inset(0px round ${borderRadius})` : clipPath, backgroundColor },
    };
  };
  const moves = (): Animation[] => [dialog, panel].flatMap((el) => el.getAnimations()).filter(({ id }) => id === ID);

  /** The pose it comes from and goes to. */
  const away = (home: Pose, side: DialogSide): Pose => {
    if (side !== "center") {
      const off = side === "right" ? `${dialog.offsetWidth}px 0px` : `0px ${dialog.offsetHeight}px`;
      return { ...home, dialog: { ...home.dialog, translate: off } };
    }
    const from = opener && onScreen(opener);
    if (!from) return { ...home, dialog: { translate: "0px 1.25rem", scale: "0.97", opacity: "0" } };
    const { translate, inset } = foldInto(from, dialog.getBoundingClientRect());
    const { borderRadius, backgroundColor } = getComputedStyle(opener);
    const clear = /^(transparent|rgba\(.*, 0\))$/.test(backgroundColor);
    return {
      dialog: { ...home.dialog, translate },
      panel: {
        clipPath: `inset(${inset} round ${visibleRadius(borderRadius, from)})`,
        backgroundColor: clear ? home.panel.backgroundColor : backgroundColor,
      },
    };
  };

  return {
    async play(way, side) {
      const running = moves();
      const dragged = dialog.style.translate !== "";
      const now = running.length > 0 || dragged ? pose() : null;
      for (const move of running) move.cancel();
      dialog.style.translate = "";
      hidden?.cancel();
      if (prefersReducedMotion()) return true;

      const home = pose();
      const far = away(home, side);
      const [from, to] = way === "in" ? [now ?? far, home] : [now ?? home, far];
      if (side === "center") hidden = opener?.animate({ opacity: [0, 0] }, { duration: 1, fill: "forwards" });
      const timing: KeyframeAnimationOptions = {
        id: ID,
        duration: way === "in" ? IN : OUT,
        easing: EASE,
        fill: way === "out" ? "forwards" : "none",
      };
      const animations = [
        dialog.animate([from.dialog, to.dialog], timing),
        panel.animate([{ clipPath: from.panel.clipPath }, { clipPath: to.panel.clipPath }], timing),
        // The button's colour is only seen near the button: it turns to paper early, and back late.
        panel.animate(
          [{ backgroundColor: from.panel.backgroundColor }, { backgroundColor: to.panel.backgroundColor }],
          way === "in"
            ? { ...timing, duration: IN * 0.35, easing: "ease-out" }
            : { ...timing, delay: OUT * 0.45, duration: OUT * 0.35, easing: "ease-in", fill: "both" },
        ),
      ];
      return Promise.all(animations.map((animation) => animation.finished)).then(
        () => true,
        () => false, // cancelled: it was turned round
      );
    },
    dispose() {
      for (const move of moves()) move.cancel();
      hidden?.cancel();
    },
  };
}

function onScreen(el: HTMLElement): Box | null {
  const box = el.getBoundingClientRect();
  const inView = box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
  return box.width > 0 && inView ? box : null;
}
