// Folds a badge up sideways, with its padding and the gap after it, so what follows closes in. No React here.
import { prefersReducedMotion } from "../internal/media";

export interface Fold {
  /** Resolves true once it's folded, false if it was stopped before. */
  done: Promise<boolean>;
  /** Opens it again, smoothly or at once. */
  open: (smoothly: boolean) => void;
}

/** The room its row keeps between it and the next one, which would close with a jump. */
function gapAfter(root: HTMLElement): number {
  const row = root.parentElement;
  if (!row || row.children.length < 2) return 0;
  const { display, columnGap } = getComputedStyle(row);
  return display.endsWith("flex") ? parseFloat(columnGap) || 0 : 0;
}

export function foldUp(root: HTMLElement): Fold {
  root.setAttribute("data-anwyn-leaving", "");
  const clear = (): void => root.removeAttribute("data-anwyn-leaving");
  if (prefersReducedMotion()) return { done: Promise.resolve(true), open: clear };

  const timing: KeyframeAnimationOptions = { duration: 240, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" };
  const style = getComputedStyle(root);
  const moves = [
    root.animate(
      {
        paddingInline: [`${style.paddingInlineStart} ${style.paddingInlineEnd}`, "0px"],
        marginInlineEnd: [style.marginInlineEnd, `${-gapAfter(root)}px`],
        minWidth: ["0px", "0px"],
        opacity: [1, 0],
        // Among words its width is that of its parts. Anywhere else it may have one of its own.
        ...(style.display === "inline" ? null : { width: [style.width, "0px"], overflow: ["clip", "clip"] }),
      },
      timing,
    ),
    ...Array.from(root.querySelectorAll(".anwyn-badge-dot, .anwyn-badge-roll, .anwyn-badge-remove"), (part) => {
      const now = getComputedStyle(part);
      return part.animate(
        {
          width: [now.width, "0px"],
          minWidth: ["0px", "0px"],
          marginInline: [`${now.marginInlineStart} ${now.marginInlineEnd}`, "0px"],
        },
        timing,
      );
    }),
  ];
  const all = async (): Promise<boolean> => {
    try {
      await Promise.all(moves.map((move) => move.finished));
      return true;
    } catch {
      return false;
    }
  };
  return {
    done: all(),
    open(smoothly) {
      const end = (): void => {
        for (const move of moves) move.cancel();
        clear();
      };
      if (!smoothly) {
        end();
        return;
      }
      for (const move of moves) move.reverse();
      void all().then(end);
    },
  };
}
