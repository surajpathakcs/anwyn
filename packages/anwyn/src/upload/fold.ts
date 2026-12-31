// Folds the sheet to one line as the first files come, opens it as the last one goes, and lets the list grow and
// shrink. No React.
import { prefersReducedMotion } from "../internal/media";

/** Gathers speed, so the way is seen, and lands softly. */
export const GLIDE = { duration: 440, easing: "cubic-bezier(0.4, 0, 0.1, 1)" };

/** What travels to its new place in the sheet. The words would cross them, so they wait and then fade in at theirs. */
const PARTS = ".anwyn-upload-fan, .anwyn-upload-choose";

export interface Fold {
  /** Call before the files change: it takes note of what's on screen, which may be halfway. */
  note: () => void;
  /** Call once they have: it glides there from what was noted. Returns the time and curve to go along with. */
  settle: () => KeyframeAnimationOptions;
}

interface Look {
  face: number;
  list: number;
  gap: string;
  parts: Map<Element, DOMRect>;
  isBare: boolean;
  /** How much of the words is seen. */
  words: string;
}

export function createFold(list: HTMLElement): Fold {
  const face = list.previousElementSibling as HTMLElement;
  // The fan, the words, the button.
  const words = face.children[1];
  let noted: Look | null = null;
  let moves: Animation[] = [];

  const look = (): Look => {
    const { left, top, height } = face.getBoundingClientRect();
    const parts = [...face.querySelectorAll(PARTS)].map((part): [Element, DOMRect] => {
      const box = part.getBoundingClientRect();
      return [part, new DOMRect(box.left - left, box.top - top, box.width, box.height)];
    });
    return {
      face: height,
      list: list.offsetHeight,
      gap: getComputedStyle(list).marginTop,
      parts: new Map(parts),
      isBare: list.childElementCount === 0,
      words: getComputedStyle(words).opacity,
    };
  };

  return {
    note() {
      noted = prefersReducedMotion() || !("animate" in face) ? null : look();
    },
    settle() {
      const was = noted;
      noted = null;
      for (const move of moves) move.cancel();
      moves = [];
      if (!was) return GLIDE;
      const now = look();
      const move = (el: Element, from: Keyframe, to: Keyframe): void => {
        moves.push(el.animate([from, to], GLIDE));
      };
      if (was.list !== now.list) {
        // Cut at its lower edge only, as tiles may come from above.
        const clipPath = "inset(-100vmax -100vmax 0px)";
        move(
          list,
          { height: `${was.list}px`, marginTop: was.gap, clipPath },
          { height: `${now.list}px`, marginTop: now.gap, clipPath },
        );
      }
      if (was.face === now.face) return GLIDE;
      // Held at the top, where the parts were measured from.
      const held = { boxSizing: "border-box", alignContent: "start", overflow: "clip" };
      move(face, { ...held, height: `${was.face}px` }, { ...held, height: `${now.face}px` });
      for (const [part, to] of now.parts) {
        const from = was.parts.get(part);
        if (!from) continue;
        const transformOrigin = "0 0";
        move(
          part,
          { translate: `${from.x - to.x}px ${from.y - to.y}px`, scale: from.width / to.width, transformOrigin },
          { translate: "0px 0px", scale: 1, transformOrigin },
        );
      }
      // Another file halfway leaves them where they are, and what's seen of them.
      const seen = was.isBare === now.isBare ? was.words : "0";
      const fade: KeyframeAnimationOptions = { duration: 220, delay: 200, easing: "ease", fill: "backwards" };
      moves.push(words.animate([{ opacity: seen }, { opacity: 1 }], fade));
      return GLIDE;
    },
  };
}
