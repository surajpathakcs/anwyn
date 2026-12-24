// Rolls old words out and new ones in, and takes the width along. It works from copies of what was drawn, so the words
// may be anything React can render. No React here.
import { prefersReducedMotion } from "../internal/media";

const HOUSE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

export interface Roller {
  /** After every render. `way` is 1 to roll up and -1 to roll down. */
  drawn: (way: 1 | -1) => void;
  dispose: () => void;
}

const widthOf = (el: Element): number => parseFloat(getComputedStyle(el).width);

function copyOf(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement;
  for (const named of [copy, ...copy.querySelectorAll("[id]")]) named.removeAttribute("id");
  return copy;
}

/** `now` holds the words, in `box`, which has their width. The old ones leave through `was`, laid over them. */
export function createRoller(box: HTMLElement, now: HTMLElement, was: HTMLElement): Roller {
  let text = now.textContent;
  let copy = copyOf(now);
  let rolling: Animation[] = [];

  const stop = (): void => {
    for (const move of rolling) move.cancel();
    rolling = [];
    box.removeAttribute("data-anwyn-rolling");
  };

  return {
    drawn(way) {
      const old = copy;
      const changed = now.textContent !== text;
      copy = copyOf(now);
      if (!changed) return;
      text = now.textContent;
      // One that has folded away and is being used for somebody else has nothing to roll from.
      if (prefersReducedMotion() || box.closest("[data-anwyn-leaving]")) {
        stop();
        return;
      }

      // Where everything is at this moment: a change may come in the middle of the last one.
      const { translate, opacity } = getComputedStyle(now);
      const midway = rolling.some((move) => move.playState === "running");
      was.append(old);
      const from = midway ? widthOf(box) : widthOf(old);
      stop();
      const to = widthOf(box);

      const leaving = old.animate(
        [
          { translate: midway ? translate : "0 0", opacity: midway ? opacity : 1 },
          { translate: `0 ${-0.8 * way}em`, opacity: 0 },
        ],
        { duration: 200, easing: "cubic-bezier(0.4, 0, 0.8, 0.6)", fill: "forwards" },
      );
      leaving.finished.then(
        () => old.remove(),
        () => old.remove(),
      );
      rolling = [
        now.animate(
          [
            { translate: `0 ${0.8 * way}em`, opacity: 0 },
            { translate: "0 0", opacity: 1 },
          ],
          { duration: 420, delay: 40, easing: HOUSE, fill: "backwards" },
        ),
      ];
      if (from === to || !(from >= 0 && to >= 0)) return;
      const widening = box.animate({ width: [`${from}px`, `${to}px`] }, { duration: 420, easing: HOUSE });
      rolling.push(widening);
      box.setAttribute("data-anwyn-rolling", "");
      widening.finished.then(
        () => box.removeAttribute("data-anwyn-rolling"),
        () => undefined, // The next change has it now.
      );
    },
    dispose() {
      stop();
      was.replaceChildren();
    },
  };
}
