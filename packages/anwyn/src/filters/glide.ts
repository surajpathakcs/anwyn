// How filters come, go and close the gap. DOM and WAAPI, no React.
import { prefersReducedMotion } from "../internal/media";

const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

export interface Glide {
  /** Call it after every render: whatever has another place now glides there. */
  settle: () => void;
  stop: () => void;
}

/** `row` holds the filters, each with data-anwyn-id. `past` is where those that leave fade. */
export function createGlide(row: HTMLElement, past: HTMLElement): Glide {
  let spots = new Map<string, { x: number; y: number; width: number; el: HTMLElement }>();
  let width = 0;

  const leave = (el: HTMLElement, x: number, y: number, wide: number): void => {
    const copy = el.cloneNode(true) as HTMLElement;
    delete copy.dataset.anwynId;
    Object.assign(copy.style, { position: "absolute", left: `${x}px`, top: `${y}px`, width: `${wide}px`, margin: "0" });
    past.append(copy);
    const drop = (): void => copy.remove();
    copy
      .animate([{ opacity: 1 }, { opacity: 0, scale: "0.94" }], { duration: 130, fill: "forwards" })
      .finished.then(drop, drop);
  };

  return {
    settle: () => {
      const was = spots;
      const isResized = row.clientWidth !== width;
      width = row.clientWidth;
      spots = new Map(
        [...row.querySelectorAll<HTMLElement>("[data-anwyn-id]")].map((el) => [
          el.dataset.anwynId ?? "",
          { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, el },
        ]),
      );
      if (isResized || prefersReducedMotion()) return;
      for (const [id, { x, y, width: wide, el }] of was)
        // One that was never finished is just gone.
        if (!spots.has(id) && !el.hasAttribute("data-anwyn-draft")) leave(el, x, y, wide);
      for (const [id, { x, y, el }] of spots) {
        const from = was.get(id);
        if (!from) {
          el.animate({ opacity: [0, 1] }, { duration: 160, easing: "ease" });
          continue;
        }
        const by = { x: from.x - x, y: from.y - y };
        // To another line it would cross the others. Added to a glide that's still going on, so none starts with a jump.
        if (by.y !== 0) el.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease" });
        else if (by.x !== 0)
          el.animate([{ translate: `${by.x}px 0` }, { translate: "0 0" }], {
            duration: 300,
            easing: EASE,
            composite: "add",
          });
      }
    },
    stop: () => past.replaceChildren(),
  };
}
